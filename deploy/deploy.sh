#!/bin/sh
# Run on the server: bring it up to date with the latest release on main.
set -eu
cd "$(dirname "$0")/.."

git pull --ff-only
docker compose -f docker-compose.prod.yml up --build --detach --wait
docker image prune --force
