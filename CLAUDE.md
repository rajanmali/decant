# Decant — Claude Instructions

**Project:** A fragrance collection app. Look up perfumes, keep lists of what you own and want, log what you wear, and see your taste on a scent wheel. It is also a portfolio piece showing full stack work with a Python backend.

The working name is Decant.

## What it does

- **Catalogue:** search perfumes; each has a top / heart / base notes pyramid.
- **Lists:** owned, wishlist, liked, tried. Owned entries are tagged bottle, decant or sample.
- **Occasions:** work, weekends, evenings, special.
- **Wear log:** what you wore and when. Part of the MVP.
- **Scent wheel:** your perfumes placed around a ring of 14 families.
- **Own entries:** add any perfume the dataset lacks. Private to you.

Not in the MVP: recommendations and the gap finder. See [`PRODUCT.md`](./PRODUCT.md).

## Stack

| Layer | Choice |
|---|---|
| Web (`web/`) | Next.js App Router, TypeScript, Tailwind CSS |
| API (`api/`) | FastAPI, Python 3.12, uv, Pydantic v2 |
| Database | PostgreSQL 16, SQLAlchemy 2, Alembic |
| Web tests | Vitest, React Testing Library, Playwright, axe |
| API tests | pytest (against a real PostgreSQL), ruff, mypy |
| Local | Docker Compose |
| Hosting | AWS (see `docs/PLAN.md`) |

## Who writes what

Claude writes the Python. **Rajan reviews every PR that touches `api/` before it is merged.** Rajan needs to be able to explain this code in an interview, so:

- keep Python PRs small (one issue, ideally under 300 changed lines of non-generated code);
- add a "How it works" section to the PR body saying what each part does and why;
- prefer plain, readable code over clever abstractions.

## Critical constraints

- **Every read and write of user data is scoped to the signed-in user on the server.** Never take a user id from the request.
- **User-added perfumes are private.** They must not appear in another user's search, pages or API responses.
- **The wheel is our own design.** It uses the 14 family names of Michael Edwards' Fragrance Wheel, with a "not affiliated" credit. Do not copy its artwork, logo, text or per-perfume classifications, or any retailer's printed material.
- **Perfume data comes only from licensed sources.** Do not scrape Fragrantica or any other site. Keep the Scento credit (CC BY 4.0) visible in the app and README.
- **No bottle photos** unless their licence allows it. Use our own placeholder.
- **This repo is public.** No secrets, personal contact details or private notes in any file, commit or issue.
- **Server validation is the source of truth.** Client validation is for convenience only.

## Conventions

- The browser talks to one origin: Next.js forwards `/api/*` to FastAPI.
- API types for the web app are generated from FastAPI's OpenAPI schema, not written by hand.
- Every schema change has an Alembic migration.
- Phone screens first; check 390px wide before desktop.

## Workflow

- [`docs/PLAN.md`](./docs/PLAN.md) — phases, data model, routes.
- [`AGENTS.md`](./AGENTS.md) — branches, commits, PRs and merging. Follow it.
- [`SECURITY.md`](./SECURITY.md) — applies to every PR touching the API, sign-in or input handling.
- [`DESIGN.md`](./DESIGN.md) — visual direction, the 25 design guidelines and the wheel. Before delivering any UI change, screenshot it at 1440, 768 and 390px, check it against the guidelines, fix, and re-shoot.

Work one issue at a time, without parallel subagents, unless Rajan asks.

## Build notes

The owner is writing about building this app. After notable problems, decisions or firsts, add a short factual entry to `notes/decant-journal.md` (gitignored, never committed). Leave the "My notes" lines for the owner.

## Env vars

Defined in `.env.example`. Never commit `.env` or any real secret.
