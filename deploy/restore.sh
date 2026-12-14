#!/bin/sh
# Run on the server: replace the database with a backup. See docs/DEPLOY.md.
# The database being replaced is kept as decant_old.
set -eu
cd "$(dirname "$0")/.."
PATH="$PATH:/snap/bin"

name=${1:?usage: ./deploy/restore.sh db/decant-<n>.dump}
bucket=${BACKUP_BUCKET:-$(sed -n 's/^BACKUP_BUCKET=//p' .env | tail -n 1)}
[ -n "$bucket" ] || { echo "Set BACKUP_BUCKET in .env" >&2; exit 1; }

file=$(mktemp)
trap 'rm -f "$file"' EXIT

compose() { docker compose -f docker-compose.prod.yml "$@"; }
sql() { compose exec -T db psql -U decant -d postgres -v ON_ERROR_STOP=1 -c "$1"; }

aws s3 cp --only-show-errors "s3://$bucket/$name" "$file"

# Load into a new database first, so a bad backup leaves the live one untouched.
sql "DROP DATABASE IF EXISTS decant_restore"
sql "CREATE DATABASE decant_restore"
compose exec -T db pg_restore -U decant -d decant_restore --exit-on-error <"$file"

# A database cannot be renamed while the API is connected to it.
compose stop api
sql "DROP DATABASE IF EXISTS decant_old"
sql "ALTER DATABASE decant RENAME TO decant_old"
sql "ALTER DATABASE decant_restore RENAME TO decant"
compose up --detach --wait api
echo "Restored $name. The previous database is decant_old."
