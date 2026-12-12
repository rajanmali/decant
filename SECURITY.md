# Security Rules — Decant

Standing rules for every PR.

## Access control

| Resource | Signed out | Signed in |
|---|---|---|
| Search and dataset perfume pages | Allow | Allow |
| Own user-added perfumes | 404 | Owner only; others get 404 |
| Lists, ratings, notes, wear log, wheel | 401 | Own data only |
| Account deletion | 401 | Own account only |
| Demo account | Read only | Read only |

Return 404, not 403, for another user's records, so their existence is not revealed.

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

| Endpoint | Limit |
|---|---|
| Request a sign-in link | 5 per 15 minutes per IP and per address |
| Search | 60 per minute per IP |
| Writes | 30 per minute per user |

## Secrets and personal data

- Secrets only in environment variables. The repo is public.
- Store no more than email, display name and what the user enters.
- Never log email addresses, tokens or session ids.
- Deleting an account removes all of that user's data.
