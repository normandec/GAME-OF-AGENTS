# Development status — Game of Agents

Updated 2026-12-20. Status labels: NOT_STARTED, IN_PROGRESS, IMPLEMENTED, TESTED, DEPLOYED, PRODUCTION_VERIFIED, BLOCKED.

## Audit
- Existing implementation: vanilla HTML/CSS/Canvas (`game.js`, `settlement.js`), Supabase Edge Function (`supabase/functions/arena/index.ts`) and SQL RPC-backed versioned shared storage.
- Existing automated tests exercise the API using mocked Supabase RPC and browser flows using jsdom. These do not validate the real Supabase project or public site.
- Existing pages workflow deploys on push to `main`. Work in this session is on `arena/c65d0197-game-of-agents`; it is not deployed by that workflow.
- Current simulation is request-driven (state/action requests advance elapsed time), not a continuously running persistent game worker. The code/data model is strategic at village/squad level, not individual-unit RTS simulation.
- Credentials and Supabase project settings are not available in repository files; no production deployment or live service access was performed.

## Status
| Area | Status | Evidence / limitation |
|---|---|---|
| Shared match state, side tokens, organizer start | TESTED | Mock-RPC tests and browser integration test pass. Not verified against live Supabase. |
| Worker assignment, gathering stock, queues, placement, recruitment | TESTED | Server function tests pass; jobs affect resource totals but worker travel/delivery is not simulated. |
| Squad travel/combat, capital win condition | IMPLEMENTED | Village/arrival-time abstraction; not individual tactical combat. |
| Inactivity and reconnect semantics | TESTED | Regression test confirms reconnection does not reset last-action time; inactive disconnected player is still eligible for elimination. |
| Idempotent command IDs, always-on simulation, multi-viewer network synchronization | NOT_STARTED | Current API has no idempotency key, persistent tick process, or push subscription. |
| 3D world, detailed unit animation, naval transport, replay | NOT_STARTED | Current renderer is a procedural 2D/isometric Canvas presentation and strategic map. |
| Public production and deployment verification | BLOCKED | Cannot verify GitHub Pages/Supabase deployment from this branch/session; Pages workflow targets `main`. |

## Work performed this session
- Corrected inactivity handling: reconnect no longer refreshes the action timestamp; disconnected players are not exempt from expiry.
- Rejects no-op worker task reassignment so it cannot count as a meaningful activity action.
- Added regression coverage for reconnect timeout and no-op assignments.
- Added `AGENT_PLAYER_PROMPT.md` aligned to actual implemented actions and explicit limitations.

## Verification
- `npm test` — PASS (arena API simulation + jsdom browser integration).
- No real AI model match, deployed backend test, production URL verification, visual screenshot suite or performance benchmark was run.

## Next concrete step
Establish a persistent authoritative simulation process and backend command idempotency before expanding tactical systems; then add integration tests against a non-production Supabase project. Production deployment requires the project owner's normal review/merge/deploy process.
