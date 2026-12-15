# Saved simulations and personal history

Use **Save simulation** in any workspace. A simulation can be saved before running it or during playback. Choose a title of 1 to 120 characters after trimming. Duplicate titles are allowed. A guest can dismiss the account prompt and continue working. Navigating to sign in clears unsaved inputs and returns to the simulator without saving automatically.

The dashboard lists up to three recently updated saves. The private library at `/saved-simulations` shows only explicit saves. Running an algorithm creates no history entry. The library supports title search, filtering, sorting, rename and confirmed deletion. Open a card to restore its inputs. **Update saved simulation** edits the open record. **Save as new simulation** creates an independent copy and leaves the original as the editing target. Navigation away from an edited saved record prompts before discarding changes. Keep a copy before reloading the browser or signing out.

## Private HTTP API

The base path is `/api/simulations`. Include the session cookie and send JSON for writes. POST, PATCH and DELETE require a trusted Origin. Every handler derives the owner from the verified session. Every lookup, count, update and deletion includes the owner. Unknown and non-owned records both return 404. Mongoose document saves also constrain the owner in the write predicate. The API uses private, no-store responses.

| Method and suffix | Request | Success |
| --- | --- | --- |
| POST / | title, module, algorithm and configuration | 201 with simulation |
| GET / | Optional query fields below | 200 with simulations and pagination |
| GET /:id | 24 hexadecimal digits | 200 with simulation |
| PATCH /:id | Any nonempty subset of title, algorithm and configuration | 200 with simulation |
| DELETE /:id | No body required | 200 with `{"deleted":true}` |

Example creation body

```json
{
  "title": "Page zero practice",
  "module": "page-replacement",
  "algorithm": "FIFO",
  "configuration": { "references": [0, 1, 0], "frameCount": 2 }
}
```

The `simulation` response contains id, title, module, algorithm, configuration, schemaVersion, createdAt and updatedAt. The list returns the same metadata with a compact summary in place of configuration. Pagination includes page, limit, total and totalPages. Timestamps are JSON date strings. The server sets ownership, schema version and timestamps. The module stays fixed. PATCH replaces a supplied configuration in full and validates the resulting algorithm and inputs together. Concurrent edits to the same fields use last-write-wins. There is no revision conflict UI.

| Query key | Meaning |
| --- | --- |
| search | Literal case-insensitive title fragment up to 120 characters. Regex metacharacters are escaped. |
| module | Exact simulator route slug |
| algorithm | Exact policy name, compatible with the selected module |
| sort | updated (default), newest, oldest, az or za. Ascending document ID breaks ties. |
| page | 1 through 999999, default 1 |
| limit | 1 through 50, default 12 |

Unsupported keys, duplicate query parameters, invalid identifiers, incompatible policies and malformed bodies return 400. A 401 invalidates the current session. A 403 indicates an untrusted origin. Missing storage returns 503 for authenticated operations. Network failures offer retry. After a network interruption, check the library before resubmitting a creation because the original response may have been lost.

## Restoration and testing

Version 1 uses the [database contract](DATABASE-DESIGN.md) for all five simulators. The browser and API share the pure normalized input validator. The browser converts raw fields to numbers, preserving zeros, row identifiers, order and duplicates. Playback state, history graphs, comparison output, JWTs and calculated results are excluded. Routes use `/simulators/<module>?saved=<id>`. The browser verifies ownership through the API, checks the module, version and input shape, then mounts fresh controls. Execution is always local and explicit.

Run `node --test frontend/src/saved/saved.test.js` for all 17 round trips and client checks, and `npm --prefix backend test` for HTTP ownership tests using test-only persistence doubles. Phase 27 will use the dedicated disposable Atlas database procedure from the README. Never run integration tests against the application database.
