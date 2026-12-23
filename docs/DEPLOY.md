# Deploying

One Amazon Lightsail instance runs `docker-compose.prod.yml`: Caddy (HTTPS) → web → API → PostgreSQL. Only ports 80 and 443 are public.

Sign-in is on (Google and email links). Each release is deployed by running `./deploy/deploy.sh` on the server; migrations run when the API container starts.

## Before creating anything

- Check the price in the console. About US$12 a month is expected for the 2 GB Linux plan with a public IPv4 address (third-party figure, December 2026).
- Set a budget alert at US$20 (Billing → Budgets). On the Free plan, credits pay until it ends; upgrade to the Paid plan before relying on the site.

## The server (once)

1. In Lightsail, create an instance: Linux, OS only, **Ubuntu 24.04 LTS**, **2 GB** of memory.
2. Attach a **static IP** to it.
3. Under Networking, allow **HTTPS (443)** as well as SSH and HTTP, for IPv4 and IPv6.
4. In DNS, add an `A` record for `decant.rajanmali.com` pointing at the static IP. In Cloudflare set it to **DNS only** (grey cloud).
5. Connect with the browser SSH button and run:

```bash
# Swap, so building the web app does not run out of memory
sudo fallocate -l 2G /swapfile && sudo chmod 600 /swapfile
sudo mkswap /swapfile && sudo swapon /swapfile
echo '/swapfile none swap sw 0 0' | sudo tee -a /etc/fstab

# Docker, from Ubuntu's packages
sudo apt-get update && sudo apt-get install -y docker.io docker-compose-v2 git
sudo usermod -aG docker "$USER"
exit
```

6. Connect again (so the group applies), then:

```bash
git clone --branch main https://github.com/rajanmali/decant.git
cd decant
(umask 077; printf 'DOMAIN=decant.rajanmali.com\nPOSTGRES_PASSWORD=%s\n' "$(openssl rand -hex 24)" > .env)
./deploy/deploy.sh
```

The password is only read when the database is first created; changing it in `.env` later does not change it in PostgreSQL.

## Backups (once)

The database is copied every night to a Lightsail bucket, and each copy is kept for 14 days. The server is allowed into the bucket directly, so there are no access keys to store.

1. In Lightsail → Storage, create a bucket in the same region as the server, on the smallest plan (about US$1 a month; check the price). Keep it **private** and leave versioning off, so old copies really are overwritten.
2. In the bucket's Permissions, under **Resource access**, attach the instance.
3. On the server:

```bash
sudo snap install aws-cli --classic
cd ~/decant
echo 'BACKUP_BUCKET=<the bucket name>' >> .env
./deploy/backup.sh
echo "17 3 * * * $USER $PWD/deploy/backup.sh 2>&1 | logger -t decant-backup" | sudo tee /etc/cron.d/decant-backup
```

The last line runs it at 03:17 UTC every night. Its output is in `journalctl -t decant-backup`.

To be told when a night is missed, create a cron monitor in Sentry (schedule `17 3 * * *`, UTC) and add its check-in address, without `?status=...`, to `.env` as `BACKUP_CHECKIN_URL`.

### Restoring

```bash
aws s3 ls s3://<the bucket name>/db/        # pick a copy by its date
./deploy/restore.sh db/decant-<n>.dump
```

The site is down for a few seconds. The database it replaced is kept as `decant_old` until the next restore. A restore brings back anything deleted since the copy was made, including accounts.

Try a restore once after setting up. A backup that has never been restored is not known to work.

## Error reports (once)

1. Create a free account at sentry.io and a project for FastAPI. In the project's Security & Privacy settings, turn on **Prevent Storing of IP Addresses**.
2. On the server, add the project's DSN to `.env` as `SENTRY_DSN=...`, then run `./deploy/deploy.sh`.
3. Check that a report arrives:

```bash
docker compose -f docker-compose.prod.yml exec api uv run --no-sync python -c \
  "from app import monitoring; import sentry_sdk; monitoring.start(); sentry_sdk.capture_message('Test from the server')"
```

The web server uses the same `SENTRY_DSN`, so its errors arrive in the same project.

A report holds the route, the lines of code and the kind of error. `api/app/monitoring.py` and `web/src/lib/monitoring.ts` leave out request bodies, headers, cookies, query strings, variables and error messages.

## Releasing

After a `dev` → `main` PR is merged, on the server: `cd decant && ./deploy/deploy.sh`.

## Looking when something is wrong

```bash
docker compose -f docker-compose.prod.yml ps
docker compose -f docker-compose.prod.yml logs --tail 100 caddy web api
```

## Known limit: `/%` over HTTP/2 (#159)

An address with a broken percent-encoding (`/%`, `/%zz`) gets a clean `400` over HTTP/1.1, but over HTTP/2 the connection is reset (`ERR_HTTP2_PROTOCOL_ERROR` in a browser). Reproduced locally with `caddy:2-alpine` (v2.11) in front of `next start`: Caddy itself does it, before any `Caddyfile` route runs. Go's HTTP/2 server rejects a request path it cannot parse and resets the stream, so a `path_regexp` matcher with `respond 400` never sees the request (tried, no change). The only `Caddyfile` switch that avoids it is turning HTTP/2 off, which slows every real page, so it is left as it is. Valid addresses, including `/a%20b` and `?x=%zz` in the query, are fine.

To check on the server after a Caddy upgrade: `curl -sk --http2 --path-as-is -o /dev/null -w '%{http_code}\n' https://$DOMAIN/%zz` prints `400` once fixed, `000` while it is not.

## Not done yet (#88)

- Sign-in: `RESEND_API_KEY`, `EMAIL_FROM`, `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET` in `.env`, once each. **Turn it on only while nightly backups are running.**
