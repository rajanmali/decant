#!/bin/sh
# Run nightly on the server: copy the database to the backup bucket. See docs/DEPLOY.md.
# There are 14 slots, used in turn, so a copy is overwritten after two weeks.
set -eu
cd "$(dirname "$0")/.."
PATH="$PATH:/snap/bin" # where the AWS command lives; cron does not look there

# A value from the environment wins over the one in .env. If .env repeats a line, the last wins.
setting() {
  eval "value=\${$1:-}"
  [ -n "$value" ] || value=$(sed -n "s/^$1=//p" .env | tail -n 1)
  printf '%s' "$value"
}

bucket=$(setting BACKUP_BUCKET)
checkin=$(setting BACKUP_CHECKIN_URL)
[ -n "$bucket" ] || { echo "Set BACKUP_BUCKET in .env" >&2; exit 1; }

file=$(mktemp)

# However the script ends, remove the local copy and report how it went.
finish() {
  status=$?
  rm -f "$file"
  if [ -n "$checkin" ]; then
    result=ok
    [ "$status" -eq 0 ] || result=error
    curl --silent --show-error --max-time 10 --output /dev/null "$checkin?status=$result" || true
  fi
}
trap finish EXIT

docker compose -f docker-compose.prod.yml exec -T db pg_dump -U decant -Fc decant >"$file"
# Reading the dump's table of contents catches an empty or cut-off file.
docker compose -f docker-compose.prod.yml exec -T db pg_restore --list <"$file" >/dev/null

name=db/decant-$(($(date -u +%s) / 86400 % 14)).dump
aws s3 cp --only-show-errors "$file" "s3://$bucket/$name"
echo "$(date -u '+%Y-%m-%d %H:%M UTC') saved s3://$bucket/$name"
