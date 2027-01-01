# AI Dev Radar: handover for Phase 2B

State on 1 January 2027. Read this first, then `AI_DEV_RADAR_PLAN.md` for decisions and details.

## Current state

| Item | State |
| --- | --- |
| Phase 2A | Complete and reviewed on branches. Not merged or deployed by this work |
| Phase 2B | **Not started. Needs the owner's approval** |
| Backend code | `HenFaibishProjects/clonexTracker`, branch `feat/ai-dev-radar-phase-2a`, module `src/ai-dev-radar` |
| Plan and handover | `lidasoftwarenet-hash/LidaWebsite`, branch `docs/ai-dev-radar-plan` |
| Local backend checkout | `C:\Projects\clonexTracker-ai-dev-radar`. Do not use the older `C:\Projects\clonex-tracker` |
| Production database | No Radar roles, schema or tables have been created |

If Phase 2A is not merged when Phase 2B starts, branch from `feat/ai-dev-radar-phase-2a`.

## Limits that still apply

- Do not merge, deploy, change the production database, enable scheduled jobs or buy infrastructure without approval.
- Do not add packages without approval.
- Do not use artificial keep-alive traffic.
- Do not change `ADS_ENABLED` or `CMP_AND_DASHBOARD_READY`.
- Never reuse an existing application credential for Radar. Keep security details out of these public repositories.
- Respect source terms. Do not collect from the Cursor forum.

## What exists

- `configuration/`: environment settings, intervals and the registry of seven tools
- `database/`: separate connection with bounded retries and an access check
- `entities/` and `migrations/`: six tables and three roles
- `collectors/`: the `RadarCollector` contract and `RadarCollectorRunner`. **There are no real collectors**
- `GET /api/ai-dev-radar/health`: status and check time only

Radar is off unless `AI_RADAR_ENABLED=true`. The backend uses the reader role. Collectors use the writer role in a separate process. `configuration`, `database` and `collectors` must not import NestJS, and a test enforces this.

## Phase 2B work, in order

1. Shared HTTP client: fixed hosts, timeouts, size and redirect limits, ETags, `Retry-After`, GitHub reset times and backoff
2. Source state: leases, cursors, due jobs and stored wait times in `source_state`
3. GitHub releases
4. npm channels, changelogs and service status
5. GitHub issues, with a resumable first load by creation date
6. Standalone command that runs due jobs once and exits
7. Daily reconciliation and retention
8. Memory and run-time measurements, then plan updates

Acceptance criteria are in section 13 of the plan, and rate-limit rules in section 6.1.

## Points to watch

- The runner stops waiting for a collector after 120 seconds, but cannot end its work. Every collector must pass the abort signal to its requests and check it before each write.
- A lease must last longer than the collector's time limit.
- The issues table requires a classification. Phase 2B must either store a minimal label-based result or have the schema decision reviewed. Detailed classification belongs to Phase 3.
- `releases.published_at` is required. Skip and report entries without a valid date.
- Keep provider requests outside database transactions.
- The pool has 3 connections, and database statements stop after 10 seconds. Write in small batches.
- Use recorded responses in tests. Live unauthenticated GitHub access allows 60 requests per hour.
- The migrations have not been applied to production. Until they are, schema changes can be made in `002-tables.sql`. Afterwards, add a new migration.

## Run the tests

```sh
npm ci
npm run test:ai-dev-radar
npm run test:ai-status
```

Database tests need a disposable local PostgreSQL server, never a real one. In Git Bash, with PostgreSQL 17:

```sh
export PATH="/c/Program Files/PostgreSQL/17/bin:$PATH"
initdb -D ../radar-test-data -U postgres -A trust -E UTF8
pg_ctl -D ../radar-test-data -o "-p 55432 -c listen_addresses=127.0.0.1" -l ../radar-test-data/server.log -w start
AI_RADAR_TEST_PG_PORT=55432 PGUSER=postgres npm run test:ai-dev-radar
AI_STATUS_TEST_PG_PORT=55432 PGUSER=postgres npm run test:ai-status
pg_ctl -D ../radar-test-data stop
```

Expected with the database: 23 Radar tests and 12 AI Status tests pass, none skipped.

## Waiting for the owner

1. Private production security checklist
2. Approval of Phase 2B as local work
3. Collector location, after the VPS checks in section 7.4 of the plan
4. Dedicated `ai_dev_radar` database on the existing server
5. Current Render plan, and whether merges to `master` deploy automatically

Items 1, 3, 4 and 5 do not block local Phase 2B work.
