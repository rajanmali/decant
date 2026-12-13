# Deploying

One Amazon Lightsail instance runs `docker-compose.prod.yml`: Caddy (HTTPS) → web → API → PostgreSQL. Only ports 80 and 443 are public.

This is the **bare** deployment: the catalogue and the demo work. Sign-in, backups and rate limits are not set up yet (see the end).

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

## Releasing

After a `dev` → `main` PR is merged, on the server: `cd decant && ./deploy/deploy.sh`.

## Looking when something is wrong

```bash
docker compose -f docker-compose.prod.yml ps
docker compose -f docker-compose.prod.yml logs --tail 100 caddy web api
```

## Not done yet (#22)

- Search and write rate limits (#48), and the per-IP limit on sign-in links. These need the visitor's real address passed through to the API.
- Sign-in: `RESEND_API_KEY`, `EMAIL_FROM`, `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET` in `.env`. **Leave them out until the limits and backups are in place.**
- Nightly database backups to S3. Until sign-in is on, the database holds only the dataset and the demo, which are rebuilt on every start.
