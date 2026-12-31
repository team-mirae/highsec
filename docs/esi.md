# Plan: signing in with EVE

Not built. This records how ESI features should fit, so today's code doesn't get in the way.

## What is already in place

- `src/lib/esi/public.ts` holds calls that need no token and run in the browser. The compatibility date is set in one place.
- `src/lib/storage.ts` is the only code that touches localStorage. A synced version can replace it without changes to the tools.
- The app runs on Next.js on Vercel, so route handlers can be added without moving host.

## Sign-in

1. Register an application at developers.eveonline.com, one for production and one for local development.
2. `GET /api/auth/login` sends the player to EVE SSO (OAuth 2.0 authorization code) with `state` and PKCE.
3. `GET /api/auth/callback` checks `state`, exchanges the code, and verifies the token's signature, issuer and audience against the SSO metadata.
4. The browser gets an opaque session ID in an `HttpOnly`, `Secure`, `SameSite=Lax` cookie. Nothing else.

Read endpoints and keys from the SSO metadata document rather than hard-coding them.

## Tokens

- Refresh tokens live in a database, encrypted, and never reach the browser or localStorage.
- SSO can replace a refresh token when it is used, so save the new one each time and allow one refresh per character at a time.
- One account can hold several characters. Key records by character ID, and drop them if the owner hash changes.
- Signing out deletes the session. "Remove character" deletes its tokens too.

## Calls

- Add `src/lib/esi/server.ts` for calls that need a token. Mark it `server-only`.
- Ask for scopes per feature, when the player first uses it.
- Respect `Expires`, `ETag` and the rate and error limit headers. Send a `User-Agent` with a contact address.

## First features

| Feature | Scope |
| --- | --- |
| Open a link's info window in the client | `esi-ui.open_window.v1` |
| Open the mail composer with LinkTools text | `esi-ui.open_window.v1` |
| Send a mail | `esi-mail.send_mail.v1` |

Then sync drafts and favourites, offering to import what is in localStorage at first sign-in.

## Decide first

- The database. A Postgres from the Vercel Marketplace would do.
- The domain. SSO callback addresses are fixed, so move highsec.dev here before registering the production application.
