# API reference

The local service is available at `http://localhost:3000`. Production browser requests use same-origin `/api`. Authenticated requests use the session cookie. Browser mutations require a configured trusted Origin. Private responses are non-cacheable and ownership comes from the authenticated session.

| Method and path | Input and response |
| --- | --- |
| GET `/api/health` | Public liveness. Returns status ok. |
| GET `/api/health/ready` | Public availability. Returns readiness or 503. |
| POST `/api/auth/register` | Trusted Origin. Name, email and password. Returns 201 with public user and session cookie. Duplicate registration returns 409. |
| POST `/api/auth/login` | Trusted Origin. Email and password. Returns public user and cookie or 401. Login and registration can return 429. |
| POST `/api/auth/logout` | Trusted Origin. Clears cookie and returns sign-out confirmation. |
| GET `/api/auth/me` | Session required. Returns public user with ID, name and email. |
| GET, POST `/api/simulations` | Session required. GET supports search, module, algorithm, sort, page and limit and returns paginated summaries. POST validates title, module, algorithm and configuration and returns the stored simulation. |
| GET, PATCH, DELETE `/api/simulations/:id` | Session and ownership required. GET returns the complete normalized saved configuration. PATCH accepts title and the validated algorithm/configuration pair. DELETE returns deletion confirmation. Non-owned IDs return 404. |
| GET `/api/challenges` | Public active catalog. Supports search, module, algorithm, difficulty, sort, page and limit. Returns summaries, pagination and coverage. |
| GET `/api/challenges/:id` | Public active challenge detail with configuration and answer input rules. Missing entries return 404. |
| GET `/api/challenges/progress` | Session required. Returns the student's catalog completion for requested IDs. |
| GET, POST `/api/challenges/:id/attempts` | Session required. GET returns paginated personal attempt history and progress. POST takes typed answer and UUID submissionId and returns attempt, feedback and progress. An identical replay returns the existing attempt. Conflicting reuse returns 409. |
| GET `/api/attempts` | Session required. Returns paginated personal history, with module, challenge and correctness filters. |
| GET `/api/attempts/:id` | Session and ownership required. Returns attempt and historical feedback. Missing and non-owned records return 404. |
| GET `/api/progress/dashboard` | Session required. Accepts no query parameters. Returns overview, modules, difficulties, recent activity, recent saves and recommendations. |

Malformed bodies and filters return 400, untrusted mutations 403, missing sessions 401, oversized JSON 413 and unavailable database operations 503. Public responses exclude expected answers, explanations and grading metadata. See the detailed contracts in [authentication](AUTHENTICATION.md), [saved simulations](SAVED-SIMULATIONS.md), [challenge catalog](CHALLENGE-MODE.md), [attempts and scoring](CHALLENGE-EVALUATION.md) and [student progress](STUDENT-PROGRESS.md).
