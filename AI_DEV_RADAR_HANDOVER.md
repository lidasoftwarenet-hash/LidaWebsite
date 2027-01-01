# AI Dev Radar: handover for Phase 3

State on 1 January 2027. Read this first, then `AI_DEV_RADAR_PLAN.md` for decisions and details.

## Current state

| Item | State |
| --- | --- |
| Phase 2A | Complete. Not merged or deployed |
| Phase 2B | Complete locally, awaiting owner review. Not merged or deployed |
| Phase 3 | **Not started. Needs the owner's approval** |
| Backend code | `HenFaibishProjects/clonexTracker`, branch `feat/ai-dev-radar-phase-2b`, created from `feat/ai-dev-radar-phase-2a`. Module `src/ai-dev-radar` |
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

The module's `README.md` describes the command, exit codes, source types and behavior. The backend still uses only the reader role and never starts collection.

## Phase 3 work

1. Review up to 50 real issues per repository, then extend the label mapping
2. Evidence levels, affected versions and referenced fixes
3. Daily version signals
4. Read-only API from section 8.6 of the plan

Acceptance criteria are in section 13 of the plan.

## Points to watch

- `source_state` also contains rows that are not provider sources: `_rate_limit`, `_maintenance`, and source types ending in `_initial` or `_reconcile`. The API must select rows from the provider registry.
- A stale source can have no failures, because waiting for a rate limit is not counted as a failure. Use `last_success_at`.
- Issue bodies are not stored. To fill in versions from template fields, extend the mapper and read recent issues again once.
- Issue updates do not change `evidence_level`, `affected_version`, `last_working_version` or `fixed_in_version`. Phase 3 owns these fields.
- A stored issue is deleted when its labels no longer match a bug or regression. This includes an issue whose bug label was replaced with a duplicate label.
- Copilot has both CLI versions and changelog entries without a version in `releases`. Select entries with a version for "latest version".
- Releases and issues deleted at the source are not detected. Honor removal requests manually.
- Phase 2B added `next_page` and `lease_owner` to `002-tables.sql`. Recreate local databases that used the older file. After the migrations are applied to production, add new files instead.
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

Expected with the database: 58 Radar tests and 12 AI Status tests pass, none skipped.

## Waiting for the owner

1. Private production security checklist, handled separately
2. Review of Phase 2B, and approval of Phase 3 as local work
3. Confirmation that the official status APIs may be used (section 5.3 of the plan)
4. Collector location, after the VPS checks in section 7.4 of the plan
5. Dedicated `ai_dev_radar` database on the existing server
6. GitHub token for the collector, created as described in section 6.2 of the plan
7. Current Render plan, and whether merges to `master` deploy automatically

Only item 2 blocks local Phase 3 work.
