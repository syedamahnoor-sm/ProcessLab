# Student authentication

## Browser and API flow

Use Node.js 24. Start each project from the repository root with `npm --prefix backend run dev` and `npm --prefix frontend run dev` in separate terminals. Use localhost for both ports, 5173 and 3000. If overriding VITE_API_URL, keep both sites under the same hostname. Do not mix localhost and 127.0.0.1 for browser sessions.

Registration at /register and sign-in at /login use native Fetch with credentials included. React Context holds the public user in memory. At startup it requests /me once and treats 401 as a guest. An unavailable session check offers retry on private routes. The five simulators and public Challenge Mode browsing remain open to guests. Saved Simulations and Challenge attempt history are private. Challenge submission requires the session cookie and trusted Origin. Return paths are allowlisted to the dashboard, libraries, simulator routes, challenge history and validated challenge slugs. Unrecognized destinations resolve to the dashboard.

| API | Input | Success |
| --- | --- | --- |
| POST /api/auth/register | JSON name, email, password | 201 with message, public user and cookie |
| POST /api/auth/login | JSON email, password | 200 with message, public user and cookie |
| GET /api/auth/me | Session cookie | 200 with public user |
| POST /api/auth/logout | No body required | 200 and expired cookie even during database outages |

The user contains only id, name and email. Inputs use exact allowlists. Trim names to 2-80 characters and normalize email to lowercase after trimming. Passwords retain whitespace and Unicode. Require at least eight code points and no more than 72 UTF-8 bytes. Confirmation stays in the form. Registration uses async bcrypt with a generated salt and cost 12. The unique email index handles concurrent registration. Login explicitly selects the protected hash and compares against a dummy hash for unknown email.

Expect 400 for invalid input, 401 for invalid credentials or a missing or expired session, 403 for an untrusted mutation origin, 409 for duplicate accounts, 429 for rate limits and 503 for unavailable dependencies. Unexpected errors use generic 500 responses. The two separate in-memory IP limits permit ten registrations and ten failed sign-ins per fifteen minutes. The counters reset on restart and apply to one API instance. Keep proxy trust disabled unless deployment defines trusted proxies explicitly.

## Session security

A signing key is required to register, sign in or verify a cookie. Generate it privately when configuring Phase 27 following the README. Store 32 random bytes encoded as 64 hex digits in backend/.env. Never put this value in a Vite variable. JWT_EXPIRES_IN accepts whole hours from 1h to 24h. Production requires valid signing and database configuration.

The server signs HS256 tokens with subject set to the user ObjectId, issuer processlab-api, audience processlab-web, issue time and expiration. Verification checks signature, algorithm, issuer, audience, lifetime and subject before loading the current user. Deleted accounts lose access. Use req.user.id for ownership checks on future API resources. Frontend navigation guards provide no API authorization.

The host-only processlab_session cookie uses HttpOnly, SameSite=Lax, path / and a lifetime matching the JWT. Secure is enabled in production and outside local HTTP development and testing. Deploy on same-site HTTPS origins. Credentialed CORS uses explicit origins. The trustedOrigin middleware independently rejects missing or unlisted Origin headers for all three mutations as CSRF protection. Apply it to future browser mutations. Keep private responses uncached.

Signing out clears the browser cookie. A copied token remains usable until expiry while the user exists. A failed logout offers retry. There is no blacklist, refresh token, persistent browser storage or development bypass.

## Verification boundary

Run `npm --prefix backend test` for HTTP and real cryptographic tests with isolated persistence doubles. Run `node --test "frontend/src/auth/*.test.js"` for client utilities. In Phase 27, follow the dedicated database procedure in the README and run `npm --prefix backend run test:integration`. This separate suite exercises the Express API and real Mongoose persistence in the disposable database, using an ephemeral test signing key. It never uses the application database. Keep Atlas credentials out of test output.
