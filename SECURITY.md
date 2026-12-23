# Security Rules — Decant

Standing rules for every PR.

## Access control

| Resource                               | Signed out | Signed in                  |
| -------------------------------------- | ---------- | -------------------------- |
| Search and dataset perfume pages       | Allow      | Allow                      |
| Own user-added perfumes                | 404        | Owner only; others get 404 |
| Lists, ratings, notes, wear log, wheel | 401        | Own data only              |
| Account deletion                       | 401        | Own account only           |
| Demo account                           | Read only  | Read only                  |

Return 404, not 403, for another user's records, so their existence is not revealed.

The web app answers 404 for unknown perfume ids, which is the same answer the API gives for another user's private perfume. A well-formed username that does not exist (`/nobody`, `/nobody/wheel`) deliberately stays 200: pages under `/<username>` are owner-only, so a 404 only for missing names would let anyone find out which usernames exist.

## Sign-in

- Google OAuth (with `state` and PKCE) and emailed sign-in links. No passwords.
- Email links are random (at least 128 bits), single use, expire in 15 minutes, and are stored hashed.
- The response to a link request is the same whether or not the address has an account.
- Sessions are server-side, in an `HttpOnly`, `Secure`, `SameSite=Lax` cookie.
- State-changing requests are protected against CSRF.

## Input and output

- Validate everything with Pydantic. Reject unknown fields.
- Database access through SQLAlchemy with bound parameters only.
- Render user text as text, never as HTML.

## Rate limits

| Endpoint               | Limit                                   |
| ---------------------- | --------------------------------------- |
| Request a sign-in link | 5 per 15 minutes per IP and per address |
| Search                 | 60 per minute per IP                    |
| Writes                 | 30 per minute per user                  |

## Secrets and personal data

- Secrets only in environment variables. The repo is public.
- Store no more than email, display name and what the user enters.
- Never log email addresses, tokens or session ids.
- Deleting an account removes all of that user's data.

## Response headers

Set for every response from the web app in `web/next.config.ts` (pages, static files, error pages). The browser only talks to this one origin, so Caddy passes them through.

| Header                                | Value                                                          |
| ------------------------------------- | -------------------------------------------------------------- |
| `Content-Security-Policy`             | `frame-ancestors 'none'` (enforced: nobody may frame the site) |
| `Content-Security-Policy-Report-Only` | the full policy, not yet enforced (below)                      |
| `X-Content-Type-Options`              | `nosniff`                                                      |
| `Referrer-Policy`                     | `strict-origin-when-cross-origin`                              |
| `Permissions-Policy`                  | camera, microphone, geolocation and payment off                |
| `X-Powered-By`                        | removed                                                        |

The full policy allows the site's own origin, `data:` and `blob:` images, and inline scripts and styles (Next.js writes inline scripts into each page, and nonces need every page rendered per request, which the cached pages are not). It lists no other origin: Sentry reports from the server, and Google sign-in is a redirect.

Before turning the report-only policy into an enforced one:

1. Browse the live site with the console open (search, a perfume page, sign-in by email and by Google, the wheel, add and edit a perfume, profile, sign out) and look for "Content Security Policy" warnings.
2. Run the e2e suite against a build and check the browser console output for the same.
3. Move the value of `Content-Security-Policy-Report-Only` into `Content-Security-Policy` and deploy. Roll back by moving it back.
