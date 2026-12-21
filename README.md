# Decant

Track the fragrances you own and want, log what you wear, and see your taste on a scent wheel.

**Status:** Version 0.4.0 is live at [decant.rajanmali.com](https://decant.rajanmali.com). You can search 1,479 perfumes, see each one’s notes pyramid, sign in with Google or an email link, keep lists, log what you wear, see your collection on a scent wheel, and get picks and gaps based on what you own. Your pages live at `/<username>/…`. A read-only demo is at `/demo`. See the [milestones](https://github.com/rajanmali/decant/milestones).

## Planned features

- Search perfumes and read their top, heart and base notes
- Owned, wishlist, liked and tried lists, with bottle, decant and sample tags
- Add perfumes the catalogue is missing
- Wear log
- An original 14-family scent wheel of your collection
- "You might like" picks from the notes you share, and a gap finder for seasons and occasions you have nothing for
- A username, a profile page and a settings page (privacy, sign out, delete account)

## Stack

Next.js and TypeScript · FastAPI and Python · PostgreSQL · Docker · AWS

## Running it

With Docker Desktop open:

```bash
docker compose up --build     # web :3000, api :8000, PostgreSQL :5432
docker compose down           # stop (add -v to also delete the database)
```

The API applies database migrations when it starts. API tests need the database: `docker compose up -d db`, then `cd api && uv run pytest`.

Sign-in needs a `.env` (copy `.env.example`): a [Resend](https://resend.com) key and sender for email links, and a Google client for Google sign-in. Without them the catalogue still works.

Browser tests (search, the demo, signing in, keeping a collection) run the built app against a real database and check each screen with [axe](https://github.com/dequelabs/axe-core). They use their own ports and database, so your data is left alone:

```bash
docker compose up -d db
cd web && npx playwright install chromium   # once
npm run test:e2e
```

After changing an API route or model, run `npm run generate:api` in `web/` and commit the result.

**After pulling or switching branches, run `docker compose up --build -d` again.** Code reloads while the containers run, but new migrations and dependencies only apply when they restart. A `column ... does not exist` error in the API logs means this step was missed. Without Docker you need Node 24 (see `.nvmrc`) and [uv](https://docs.astral.sh/uv/).

```bash
cd web && npm ci && npm run dev                               # http://localhost:3000
cd api && uv sync && uv run uvicorn app.main:app --reload     # http://localhost:8000/api/docs
```

Docker loads the read-only demo account on start; try it at `/demo`. Without Docker, run `uv run python -m app.demo` after the importer.

## Documents

| File | What it covers |
|---|---|
| [PRODUCT.md](./PRODUCT.md) | Who it is for and what is in scope |
| [docs/PLAN.md](./docs/PLAN.md) | Phases, data model, routes, hosting |
| [docs/DEPLOY.md](./docs/DEPLOY.md) | Putting it on AWS |
| [docs/PERFORMANCE.md](./docs/PERFORMANCE.md) | Speed budget and Core Web Vitals record |
| [DESIGN.md](./DESIGN.md) | Visual direction and the wheel |
| [SECURITY.md](./SECURITY.md) | Access rules |
| [AGENTS.md](./AGENTS.md) | Branches, commits, pull requests |
| [CLAUDE.md](./CLAUDE.md) | Instructions for Claude Code |

## Data

Perfume data: [Scento Perfume Database](https://www.scento.com/perfume-database), CC BY 4.0.
