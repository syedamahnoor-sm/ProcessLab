# ProcessLab deployment preparation

Use a Vercel Hobby frontend, a Render Free Node web service and the existing MongoDB Atlas cluster for the noncommercial university demo. Vercel supports Express as a single function, but that would change the existing server lifecycle and connection management. Render runs the existing long-lived server and publishes regional outbound CIDRs that can be allowlisted in Atlas. Vercel Static IPs require an eligible paid plan. Render Free sleeps after 15 minutes of inactivity and can take about a minute to wake. Free quotas and shared IP ranges make this a demo configuration without an uptime guarantee.

References: [Vercel Express](https://vercel.com/docs/frameworks/backend/express), [Vercel Hobby](https://vercel.com/docs/plans/hobby), [Vercel Static IPs](https://vercel.com/docs/connectivity/static-ips), [Render Free](https://render.com/docs/free), [Render outbound ranges](https://render.com/docs/outbound-ip-addresses).

## Backend setup during Phase 28D

1. Connect the repository to a Render Node Web Service with Free compute. Keep the root at the repository root because the backend imports shared validation and pure simulator algorithms from outside `backend/`.
2. Select Node 24. Use build command `npm ci --prefix backend` and start command `npm --prefix backend start`. Use `/api/health/ready` as the health check. Render provides `PORT`, and production binds to `0.0.0.0`.
3. Configure `NODE_ENV=production`, `CLIENT_ORIGIN` as the exact HTTPS Vercel origin, `MONGODB_URI` for the existing `processlab` database and `JWT_SECRET` as a new 64-hex value. Generate it with `node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"`. `JWT_EXPIRES_IN=24h` is optional. Keep credentials in Render secrets. Leave the integration URI out of production.
4. Authorize only the required Render regional outbound CIDRs in Atlas and use the application database user's existing least-privilege access. The CIDRs are shared and Atlas credentials and TLS remain required. Check that the 51 seeded records still exist before considering any seed operation.

[Render web service configuration](https://render.com/docs/web-services)

## Frontend setup during Phase 28D

Use a Vercel Hobby project linked from the `frontend` directory with no automatic production deployment during setup. Install with `npm ci` and build with `npm run build`. Build output is `dist`. Leave `VITE_API_URL` unset for the same-origin deployment. From `frontend`, set `BACKEND_ORIGIN` to the assigned Render HTTPS origin in the shell, then run `node scripts/prepare-vercel.mjs`. The script copies the built assets to the ignored `.vercel/output/static` directory and writes a Build Output API v3 routing manifest. Start from a clean generated output directory for each release. Use the official Vercel CLI from the linked project to deploy the prepared output with `vercel deploy --prebuilt` for preview and `vercel deploy --prebuilt --prod` after verification.

The API rule precedes static lookup and forwards `/api` paths to Render. Static assets are served from the build. Remaining GET and HEAD browser routes fall back to the SPA, while missing assets under `/assets` remain 404s. [Vercel prebuilt deploys](https://vercel.com/docs/cli/deploy) · [Build Output routing](https://vercel.com/docs/build-output-api/configuration)

## Session and release checks

Production cookies are Secure, HttpOnly, SameSite=Lax, host-only, and use path `/`. Browser requests go to the Vercel origin with credentials. The backend still validates the exact browser Origin on mutations and uses exact credentialed CORS. TLS ends at the hosting proxies. Express uses the configured production mode to set Secure and does not trust arbitrary forwarded IP headers. The in-memory auth limiter is process-local and may group clients behind a proxy. Verify behavior during the demo smoke test before making any proxy trust changes.

- Check liveness and readiness on the backend and through Vercel. Open a deep link directly and refresh it. Verify assets and unknown API responses.
- Use a disposable demonstration account to verify sign-in, refresh, logout and return-to-page navigation. Inspect cookie attributes and ensure Set-Cookie and Cookie survive the rewrite without a Domain override. Check GET, POST, PATCH and DELETE, JSON request bodies, query strings, Origin, error statuses and private Cache-Control headers through Vercel. Confirm the first request after a cold start behaves predictably.
- Verify all five guest simulators, saved configuration restoration, challenge submission and dashboard refresh. Ensure an unauthorized Origin is rejected and private responses are never served from a shared cache.
- A readiness failure calls for checking Atlas network ranges, credentials, database name and index permissions. A missing session calls for checking HTTPS, exact Origin and cookie forwarding. A deep-link failure calls for checking the deployed route manifest and rule order.
- Roll back by promoting the previous working Vercel deployment and rolling back the Render service to its matching revision. Keep environment settings and the existing database. Recheck readiness and sessions before reopening the demo.

The configuration is prepared locally. Provider proxy behavior, cold starts and production cookie behavior in the deployed browser remain Phase 28D verification.
