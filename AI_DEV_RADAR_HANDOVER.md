# AI Dev Radar: handover for launch

State on 1 January 2027. Read this first, then `AI_DEV_RADAR_PLAN.md` for decisions and details.

## Current state

| Item | State |
| --- | --- |
| Phases 2A, 2B and 3 | Merged to `master` in pull request #99. Radar is off by default and not active in production |
| Phase 4 | Complete on `LidaWebsite` branch `feat/ai-dev-radar-dashboard`. Not merged |
| Backend code | `HenFaibishProjects/clonexTracker`, module `src/ai-dev-radar` |
| Frontend code | `tools/ai-dev-radar`, with the article `usecase-ai-dev-radar.html` |
| Plan and handover | `lidasoftwarenet-hash/LidaWebsite`, branch `docs/ai-dev-radar-plan` |
| Local backend checkout | `C:\Projects\clonexTracker-ai-dev-radar`. Do not use the older `C:\Projects\clonex-tracker` |
| Production database | No Radar roles, schema or tables have been created |
| Schedules | None exist |

## Limits that still apply

- Do not merge, deploy, change the production database, enable scheduled jobs or buy infrastructure without approval.
- Do not add packages without approval.
- Do not use artificial keep-alive traffic.
- Do not change `ADS_ENABLED` or `CMP_AND_DASHBOARD_READY`.
- Never reuse an existing application credential for Radar. Keep security details out of these public repositories.
- Respect source terms. Do not collect from the Cursor forum.

## What exists

- Everything from Phase 2A: settings, provider registry, isolated database access, six tables, three roles and the health route
- Collectors for GitHub releases and issues, npm channels, changelogs and service status
- First load, incremental updates, daily reconciliation and retention
- A standalone command, `npm run collect:ai-dev-radar`

- Issue classification, affected versions, fix references and daily version signals
- Read-only API: overview, timeline, releases, issues and comparison

The module's `README.md` describes the command, source types, signals and API. The backend still uses only the reader role and never starts collection.

## Test the dashboard

In `LidaWebsite`, without a database or packages:

```sh
node scripts/ai-dev-radar-local.mjs
```

Open `http://127.0.0.1:5500/tools/ai-dev-radar`. Add `--state=stale`, `--state=partial` or `--state=unavailable` to see failures, or `--backend=http://127.0.0.1:PORT` to use a running Radar API. Do not start the complete backend for this: it connects to its configured database and synchronizes the schema.

The recorded data is shifted to the current date. Its issue history is incomplete, so its counts are not real measurements.

## Next: launch

1. Complete the owner's items below, and enable collection and the API in production.
2. Check `/api/ai-dev-radar/overview` in production.
3. Merge the frontend pull request.

## Points to watch

- Show a `null` count as unavailable, never as zero. Only Claude Code has regression counts.
- Show `coverage` and `isStale`. Codex and Cursor have no service status until their sources are verified.
- "Fixed" means that a release note names the issue. Use the display texts in section 8.3 of the plan.
- A stored issue is deleted when its labels no longer match a bug or regression.
- The backend and the collector must use the same interval settings.
- Copilot has both CLI versions and changelog entries without a version in `releases`. Select entries with a version for "latest version".
- Releases and issues deleted at the source are not detected. Honor removal requests manually.
- Phases 2B and 3 added `next_page`, `lease_owner` and `evidence_rule` to `002-tables.sql`. Recreate local databases that used the older file. After the migrations are applied to production, add new files instead.
- Live access without a token allows 60 requests per hour, shared by everything on the same network address. Use recorded responses in tests.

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

Expected with the database: 74 Radar tests and 12 AI Status tests pass, none skipped.

## Waiting for the owner

1. Private production security checklist, handled separately
2. Review of the frontend pull request
3. Optional: permission to use the Codex and Cursor status sources (section 5.3 of the plan)
4. Collector location, after the VPS checks in section 7.4 of the plan
5. Dedicated `ai_dev_radar` database on the existing server
6. GitHub token for the collector, created as described in section 6.2 of the plan
7. Current Render plan, and whether merges to `master` deploy automatically

Items 1, 4, 5, 6 and 7 block the launch.
