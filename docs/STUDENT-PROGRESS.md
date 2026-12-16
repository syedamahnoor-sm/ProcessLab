# Student progress dashboard

The existing `/dashboard` route remains public. Guests see the five simulators, public challenge navigation and account guidance. An authenticated student also sees personal statistics retrieved from `GET /api/progress/dashboard`. This endpoint requires a valid session and responsive MongoDB, accepts no query parameters, uses `req.user.id` as its only owner, and sends `Cache-Control: private, no-store`. The frontend uses credentialed Fetch, cancels obsolete requests and discards the view when the account changes. Failed requests show a retry action while simulator links remain usable.

## Calculation contract

There is no StudentProgress collection. The service reads active Challenge metadata and aggregates the authenticated student's ChallengeAttempt documents. It queries only eight recent attempts and eight recent SavedSimulation records for the activity feed, then returns three recent saves. Simulations are independent of challenge scores.

Current catalog counts and point totals use only active challenges. A challenge is solved when at least one owned correct attempt exists. Its earned points are the highest persisted score, capped at its current catalog maximum. Repeated correct attempts do not add points. Challenge removal or deactivation removes it from current-catalog denominators and earned points, while historical attempt records remain intact. If a challenge maximum changes, the current earned amount is capped at the new maximum; original attempt scores and feedback remain stored. Completion equals solved active challenges / active challenges × 100, or `null` for an empty active catalog.

Lifetime attempt totals include attempts for inactive or missing challenges. Accuracy equals correct attempts / all valid persisted attempts × 100, or `null` when no attempts exist. The module lifetime breakdown uses each attempt's stored challenge metadata snapshot. A legacy attempt without that snapshot still counts in overall lifetime figures but cannot be attributed to a module. A new student's dashboard shows actual active catalog counts, zero earned points and attempts, and unavailable accuracy.

The response has `overview`, five ordered `modules`, three ordered `difficulties`, `recentActivity` (at most eight), `recentSavedSimulations` (at most three), and `recommendations` (at most three). Each progress group contains `availableChallenges`, `solvedChallenges`, `availablePoints`, `earnedPoints`, and `completionPercentage`. The overview and module groups also contain `totalAttempts`, `correctAttempts`, `incorrectAttempts`, and `accuracyPercentage`. Percentages retain numerical precision in the API and are rounded only for display. Unavailable percentages are JSON `null`. Recent activity links to owned feedback or saved-simulation reopening and never contains answers, solutions or complete configurations.

## Practice recommendations

Recommendations are deterministic rules, not an assessment of ability. Among modules with unfinished active challenges, rank lower completion ratios first and use the existing module order for ties. Within a module, offer its easiest unsolved challenge, then use the stable challenge ID. A new student sees beginner questions. Solved and inactive challenges are excluded. When every active challenge is solved, one optional simulator-review link appears. When no active challenges exist, no challenge recommendation appears. Recommendations never award points.

## Verification boundary

Run `npm --prefix backend test`, the frontend Node tests, lint and build without Atlas. The backend tests include an independently calculated three-challenge fixture and authenticated HTTP tests with explicitly test-only persistence doubles. The separate `npm --prefix backend run test:integration` suite contains live Atlas progress checks for Phase 27 and must use a new, authorized disposable test database. No live persistence is claimed before that suite runs.
