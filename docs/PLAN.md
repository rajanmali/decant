# Plan — Decant

Issues and milestones on GitHub are the live task list. This file holds the shape.

## Phases

| Phase | Goal | Issues | Done when |
|---|---|---|---|
| 0. Setup | Both apps run locally, CI green | #1–#5 | One command starts the stack |
| 1. Catalogue | Search and read about perfumes | #6–#10 | A visitor can find a perfume and see its notes |
| 2. Collection | Sign in, lists, own entries, wear log | #11–#16 | A user can record what they own and wear |
| 3. Wheel | Profile and demo account | #17–#19 | A recruiter can see a filled wheel without signing up |
| 4. Ship | Quality, AWS, Builds entry | #20–#24 | Live at decant.rajanmali.com |
| Later | Recommendations, gap finder, usernames, the redesign | #25–#26, #104–#146 | Released as v0.4.0 |

The aim is as soon as possible. Python review time is likely to set the pace. If an AWS account is ready early, bring a bare deployment (part of #22) forward so later work ships continuously.

## Layout

```
web/    Next.js
api/    FastAPI, Alembic, tests
docs/
docker-compose.yml
```

## Data model

| Table | Key fields |
|---|---|
| `users` | email, username (unique), display_name, is_demo |
| `sessions` | user, hashed id, expiry |
| `login_tokens` | email, hashed token, expiry, used_at |
| `houses` | name, country, owner (only for a house a user typed) |
| `perfumes` | name, house, year, concentration, family, secondary_family, wheel_family, wheel_secondary_family, seasons, times_of_day, description, owner (empty for dataset perfumes) |
| `notes` | name, material_family |
| `perfume_notes` | perfume, note, layer (top, heart, base, unspecified) |
| `list_entries` | user, perfume, list (owned, wishlist, liked, tried); unique together |
| `user_perfumes` | user, perfume, format (bottle, decant, sample), rating, note, angle_override |
| `occasion_tags` | user, perfume, occasion |
| `wear_logs` | user, perfume, worn_on, occasion, note |

A perfume can be on several lists, and can be logged without being on any.

## API

| Route | Purpose |
|---|---|
| `GET /api/perfumes?q=` | Search (PostgreSQL trigram matching) |
| `GET /api/perfumes/{id}` | Detail with notes |
| `POST/PUT/DELETE /api/my/perfumes` | Own entries |
| `GET /api/my/lists` | Your collection |
| `PUT/DELETE /api/my/lists/{list}/{perfume_id}` | List membership |
| `GET /api/my/perfumes/{id}/details` | Your lists, format, rating and note for one perfume |
| `PATCH /api/my/perfumes/{id}/details` | Format, rating, note, occasions, override |
| `GET/POST/DELETE /api/my/wears` | Wear log |
| `GET /api/my/wheel` | Placement data |
| `GET /api/my/recommendations` | Perfumes that share notes with yours |
| `GET /api/my/gaps` | Seasons and occasions you have nothing for |
| `PATCH /api/my/account` | Change your username |
| `/api/auth/*` | Google, email link, sign out |
| `DELETE /api/my/account` | Delete everything |

## Pages

`/` search · `/perfumes/[id]` · `/add` · `/sign-in` · `/privacy` · `/demo`

Signed in, your pages are under your username: `/<username>/collection` · `/<username>/wear-log` · `/<username>/wheel` · `/<username>` (profile) · `/<username>/settings`. Only you can open them. The old `/collection`, `/wears` and `/profile` addresses redirect to yours. A username is 3 to 30 characters (lower-case letters, digits and hyphens), and some names are reserved. The demo account is `demo-user`.

## Data source

[Scento Perfume Database](https://huggingface.co/datasets/scento/perfume-database), CC BY 4.0: 1,479 perfumes in the 29 October 2026 snapshot, with families, seasons and mostly complete note pyramids.

**Coverage is thin for niche houses**: of 12 perfumes used as a first check, 2 were present. So adding your own entry has to be quick. If that proves painful, evaluate a licensed API (price and terms first).

## Sign-in and email

FastAPI owns sign-in, so it is part of the Python work. Email links are sent with Resend. Google needs an OAuth client that Rajan creates.

## Hosting

One small AWS Lightsail instance running Docker Compose (web, api, PostgreSQL) behind Caddy, with nightly database backups to a Lightsail bucket. This is meant to stay under US$20 a month; **check current prices before creating anything, and set a billing alert first.** Steps are in [`DEPLOY.md`](./DEPLOY.md).

**AWS account** (set up 13 December 2026; the site is live):

- Uses AWS's newer project-based sign-up, so there are no IAM users. The project is `decant`, with two-factor sign-in.
- On the Free plan, with US$100 of credits until 13 June 2027. Access ends when the plan does, so **upgrade to the Paid plan before relying on the site**.
- When upgrading, set a budget alert at US$20. A monthly spend limit pauses the project when reached, so set it well above the expected cost (suggested US$30).

## Needed from Rajan

- Upgrade the AWS account to the Paid plan (#88)
- Google OAuth client and a Resend API key (#11)
- House and family for demo perfumes missing from the dataset (#19)
