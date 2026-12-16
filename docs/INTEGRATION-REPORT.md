# Phase 27 integration report

The live Atlas integration suite passed, and a separate Atlas-backed browser run verified persistence across a backend restart. Production deployment remains Phase 28 work.

## Actual Atlas checks

- Application liveness returned HTTP 200 and readiness reported a connected database. Read-only driver inspection confirmed the selected application database was `processlab`, with all four expected collections and their indexes.
- The public API returned 51 unique active challenges spanning five modules, 17 algorithms and three difficulty levels with 17 challenges each. Point values were 10, 20 and 30 by difficulty, totaling 1,020. Search and combined module and algorithm filtering, difficulty filtering, sorting, pagination, detail retrieval and response field protection passed. An unsupported tracking parameter returned 400.
- The developer reported 51 inserted records on the first application seed and 51 unchanged records on the second. This run verified the resulting catalog without repeating application seeding.
- The first network-enabled disposable run passed its connection, freshness and index checks, then failed during the authentication and saved-library stage. Review identified that Mongoose copies the document save predicate without casting the owner ID. The controller now retains the hydrated BSON ObjectId, and the simulation test double checks that the update uses the persisted owner and type.
- The second disposable database passed a read-only preflight with zero collections. The suite progressed through authenticated saved-library updates and duplicate attempt checks. It stalled because the dashboard fixture waited for the server's one-time listening event after an asynchronous database request. The listener is now attached before that request. The run was interrupted and did not produce a passing suite result.
- The third authorized disposable database passed a read-only preflight with zero collections. The live suite executed **1 test, 1 passed, 0 failed, 0 skipped**. It verified bcrypt hashing against the persisted user, unique normalized email enforcement, five-module saved CRUD, seeding idempotency, public projection, concurrent same-user submission uniqueness, historical feedback, active catalog versus lifetime aggregation, and ownership checks against MongoDB. Application and disposable index inspection confirmed the unique email and challenge identifiers, saved owner and recency, attempt owner and lookup, and partial unique submission index.

## Live browser and restart

Headless Edge used the actual Vite frontend and an isolated Express process with the dedicated Atlas test database. The browser exercised the public workspace, loaded and ran examples in all five simulators, created an account and signed in through the real API from the browser, saved and reopened CPU inputs, updated the saved record, filtered the challenge catalog, submitted correct and incorrect answers, and retrieved attempt feedback and dashboard totals. A browser reload restored the session. After stopping and restarting the isolated backend without reseeding, the session reopened the same saved record and both historical attempts. A second account received 404 for the first account's saved record and feedback, then signed out and ran a guest simulator.

The personalized dashboard was checked at 1920, 1440, 1024, 768, 390 and 320 CSS pixels and had no horizontal overflow. The browser reported no uncaught exceptions. Local captures are in ignored `tmp/phase-27/`. This was a headless browser run. A full viewport-by-view matrix, screen reader testing and physical device testing were outside the completed checks.

A supplemental live HTTP check round-tripped saved configurations for all 17 algorithms, submitted each of the four answer types, accepted two distinct valid Banker sequences and rejected a malformed sequence. The infeasible-order shortage explanation is covered by the database-independent evaluator tests.

## Database-independent checks

218 frontend and 49 backend tests passed, preserving the original 266 and adding one HTTP fixture regression. The new test exercises readiness after asynchronous setup and shutdown with an active request. HTTP fixture startup and shutdown have five-second bounds, and HTTP requests have a 15-second timeout. The suite reports sanitized stage names and assertion locations, with expected and actual HTTP status when available. The suite's initial standalone preflight and fresh-database guard precede every write.

Challenge validation passed for all 51 records. Existing evaluator, configuration round-trip and controlled failure tests passed. Frontend lint, production build, backend syntax checks and bundle inspection passed. Both dependency audits reported zero vulnerabilities. The controlled outage and error tests use test doubles and document behavior independent of Atlas.

## Deployment boundary

The isolated clean copy passed both lockfile installs using the offline npm cache, 267 automated tests, challenge validation, frontend lint and build. npm reported its existing bcrypt install-script policy notice. The cryptographic and authentication tests passed with the installed bcrypt package.

After the supplemental browser and HTTP checks, scoped cleanup removed 3 disposable users, 18 saved simulations, 8 attempts and 51 seeded challenge fixtures. All four collections were verified to contain zero records. Their indexes remain. No collections were dropped.

Production hosting, HTTPS, environment and origin configuration, and deployment smoke tests remain Phase 28 work.
