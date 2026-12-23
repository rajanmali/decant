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

| Header                    | Value                                                                                   |
| ------------------------- | --------------------------------------------------------------------------------------- |
| `Content-Security-Policy` | the policy below (enforced), with `frame-ancestors 'none'` so nobody may frame the site |
| `X-Content-Type-Options`  | `nosniff`                                                                               |
| `Referrer-Policy`         | `strict-origin-when-cross-origin`                                                       |
| `Permissions-Policy`      | camera, microphone, geolocation and payment off                                         |
| `X-Powered-By`            | removed                                                                                 |

The policy allows the site's own origin, `data:` and `blob:` images, and inline scripts and styles. It lists no other origin: Sentry reports from the server, and Google sign-in is a redirect. It sets `object-src 'none'`, `base-uri 'self'` and `form-action 'self'`.

`'unsafe-inline'` stays for scripts and styles. Next.js writes inline scripts into every page, and nonces need each page rendered per request, which the cached pages here are not. The cost is that the policy does not stop an injected inline script; it still stops loading scripts, frames, forms and connections from other origins. Revisit if pages move to per-request rendering.

The headers come from Next.js, so they are on every response the web app serves. Caddy proxies them unchanged; responses Caddy answers itself (for example a redirect or an error when the app is down) do not carry them.

The policy was enforced after a real browser (Chromium, 390px and desktop) visited the home page, search, perfume pages, privacy, sign-in, the demo and its wheel, collection, wear log, add, edit and the log sheet, and recorded no violation. `web/e2e/csp.spec.ts` repeats that in CI and fails on any violation. When the app starts to load something new (an analytics script, a map, an embed), that test fails first: add the exact origin to `web/next.config.ts` and say why here. To roll back, move the policy into `Content-Security-Policy-Report-Only`.
