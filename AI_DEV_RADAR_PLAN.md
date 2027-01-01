# LiDa AI Dev Radar: revised architecture plan

Revision 5, 1 January 2027. Includes the owner's decisions and the results of Phases 2A, 2B, 3 and 4.

**Evidence:** facts here were read in source code, returned by live requests, or read in vendor documentation on 1 January 2027. Anything else is marked *assumption* or *unknown*.

## 1. Status and decisions

Revision 5. **Phases 2A, 2B and 3 are complete on feature branches and have not been deployed.** To continue, start with `AI_DEV_RADAR_HANDOVER.md`. Production stays blocked by the items in section 16.

| Topic | Decision |
| --- | --- |
| Read-only API | Module in the existing NestJS backend, `HenFaibishProjects/clonexTracker` |
| Collector | Independent scheduled process. *Awaiting approval:* the existing VPS, if it passes the checks in section 7.4 |
| Database | Existing PostgreSQL server. *Awaiting approval:* a dedicated `ai_dev_radar` database with the `ai_dev_radar` schema inside it |
| Database roles | Separate owner, writer and reader |
| Frontend | Static page in `lidasoftwarenet-hash/LidaWebsite` at `/tools/ai-dev-radar` |
| GitHub token | Owned by `lidasoftwarenet-hash`, stored as `AI_RADAR_GITHUB_TOKEN` with the collector only |
| Ads | None active at launch. One placement prepared on the companion page |
| Navigation | Main navigation unchanged. One footer link, plus homepage, search and catalog |
| LLM calls, accounts, user API keys | None |
| New paid services or packages | None without explicit approval |

### Changes from revision 2

| Revision 2 | Now | Reason |
| --- | --- | --- |
| Collectors inside the backend process | Independent process | A collector crash or memory problem cannot reach the health tracker |
| One Radar database role | Owner, writer and reader | The public backend can only read |
| Token in the backend | Token with the collector | The public backend does not need it |
| Free and paid schedule profiles | One interval setting per source | Your decision |
| Possible wake-up workflow | Removed | No artificial keep-alive traffic |

## 2. Existing architecture

### 2.1 Website

- Static HTML, CSS and JavaScript, no framework. Vercel builds `it-academy`, then `scripts/prepare-vercel-output.mjs` copies public files.
- `scripts/public-files.mjs` is a deny-list, so new files are published unless excluded. Markdown files and `*.test.*` scripts are excluded. This plan is not served by the website, but is public in the repository once pushed.
- Canonical URLs have no `.html` or `/index.html`.
- There is no single tool registry. Section 9 lists every registration point.
- Baseline before this work: SEO audit 0 errors, catalog 0 errors with 1 known warning, 24 of 24 site tests passed.

### 2.2 Backend

Source reviewed: `master` at `ba4f169`. Use a clean, current checkout for development.

- NestJS 11, TypeORM, PostgreSQL, `@nestjs/schedule`, `@nestjs/axios`, `class-validator` and the `sax` XML parser are installed.
- The same process serves a health tracker, authentication, notes, news, analytics and AI Status.
- The existing data source uses `autoLoadEntities` and `synchronize: true`. Radar entities must never be registered on it.
- CORS allows the production site and `http://127.0.0.1:5500`, but not Vercel preview domains.
- `/api/news` returns about 9.6 MB in one response. Radar lists are paginated from the start.

AI Status patterns to reuse: UTC-aligned slots, catch-up at startup, timeouts, size limits, persisted `Retry-After`, and stale labels that keep the last success. Do not reuse its HTTP calls inside an open database transaction, since Radar requests take longer.

## 3. Isolation from existing applications

### 3.1 Implemented controls

| Risk | Control | Verified by |
| --- | --- | --- |
| Radar stops the backend from starting | Own data source, opened in the background after startup | Automated tests and the real backend |
| Radar cannot be turned off | `AI_RADAR_ENABLED`, off by default | Automated tests and the real backend |
| Endless or slow connection attempts | 5-second limit, 3 attempts, then a 5-minute pause | Automated tests |
| Radar reads private data | Limited roles. Radar also checks its own access at connection and refuses excess rights | PostgreSQL tests. Reader could read 0 of 13 real application tables |
| Main application credentials are reused | The user in `DB_USERNAME` is refused | Automated tests |
| Automatic schema changes | `synchronize: false` and separate SQL migrations | PostgreSQL tests, including the main data source's own synchronization |
| Entities and migration differ | Generated schema comparison | PostgreSQL test, confirmed by deliberately changing the schema |
| Radar uses too many connections | At most 3 per process | PostgreSQL test |
| A collector fails or hangs | Each collector has an error boundary and time limit | Automated tests |
| Public route exposes other data | One GET route with two fields | Automated tests |
| Health requests use up the connections | Simultaneous checks share one database query | PostgreSQL test |
| Secrets in logs | Only error codes and variable names are logged | Automated tests and real backend logs |
| Intercepted database traffic | Certificate and hostname checks on remote connections | Local checks with trusted, untrusted and wrong-host certificates |

### 3.2 Permission model

| Role | Login | Rights |
| --- | --- | --- |
| `ai_dev_radar_owner` | No | Owns the schema and tables. Used only by migrations |
| `ai_dev_radar_writer` | Yes | Read and change rows. Cannot change structure |
| `ai_dev_radar_reader` | Yes | Read rows only |

**Dedicated database or schema?** Both work with the same code. A dedicated database on the existing server is recommended: PostgreSQL does not allow ordinary cross-database queries, and backup, size and removal are separate. It adds no cost. A schema in the existing database is the fallback if a database cannot be created.

The administrator procedure is in `src/ai-dev-radar/README.md` in the backend repository.

### 3.3 Remaining shared risk

The read-only module still shares the backend's process and deployment. It only opens a small connection and serves limited queries, so this risk is much lower than running collectors there. All databases on one server still share its disk, memory and availability.

## 4. Supported tools and coverage

| Tool | MVP | Releases | Pre-releases | Issues | Official status |
| --- | --- | --- | --- | --- | --- |
| Claude Code | Yes | Yes | Channel only (`next`) | Yes | Yes |
| OpenAI Codex CLI | Yes | Yes | Yes | Yes | Disabled, see section 5.3 |
| GitHub Copilot | Yes | CLI versions, plus Copilot announcements | CLI only | CLI only | Yes |
| Google Antigravity | Yes | CLI | None found | CLI only | None found |
| Gemini CLI | Yes, with notice | Yes | Yes | Yes | None found |
| Cursor | Yes | Dated changelog entries, mostly without versions | No usable source | **No usable source** | Disabled, see section 5.3 |
| Cline | Yes | VS Code extension | None verified | Yes | None found |
| Devin Desktop (formerly Windsurf) | Later | Official changelog | Separate page found, not evaluated | None found | Yes |
| Antigravity App | Later | Official changelog | None found | No app-specific tracker verified | None found |
| Roo Code | No | Archived, last release 15 May 2026 | | Read-only | |

Evaluation of the optional tools:

- **Cline: include.** It fits the same GitHub collector and adds only configuration.
- **Windsurf: include later as Devin Desktop.** It was renamed and needs a Markdown collector.
- **Roo Code: exclude.** The repository is archived.

Required notices:

- **Gemini CLI:** since 18 June 2026 it serves Code Assist Standard/Enterprise and paid API key users. Free, Pro and Ultra users were moved to Antigravity CLI.
- **Cursor:** "Issue reports are not available from a permitted public source." No version signal is calculated.
- **Copilot:** issues cover the CLI, not the VS Code or JetBrains integrations.

Coverage is part of the API and visible on each tool. Missing data is never displayed as zero issues or as healthy.

### Configuration-driven providers

One typed registry defines each provider: identity, enabled flag, notice, coverage, sources, tag pattern, channels, label mapping, status components and retention. Adding a tool that uses an existing source type needs one registry entry and test data. Setting `enabled: false` stops collection and hides the tool while keeping its history. A new source type needs one new collector.

## 5. Verified sources

### 5.1 GitHub repositories

| Tool | Repository | Stable tag example | Pre-release pattern |
| --- | --- | --- | --- |
| Claude Code | `anthropics/claude-code` | `v2.1.358` | None seen |
| Codex CLI | `openai/codex` | `rust-v0.180.0` | `-alpha.N` |
| Copilot CLI | `github/copilot-cli` | `v1.0.129` | `-N` |
| Antigravity CLI | `google-antigravity/antigravity-cli` | `1.6.7` | None seen |
| Gemini CLI | `google-gemini/gemini-cli` | `v0.74.1` | `-preview.N`, `-nightly.*` |
| Cline | `cline/cline` | `v4.1.30` | Ignore `cli-v`, `desktop-v` and `sdk/sdk/v`, which are other products |

- Releases: `GET /repos/{owner}/{repo}/releases?per_page=100`
- Issues: `GET /repos/{owner}/{repo}/issues?state=all&sort=updated&since=…&per_page=100`, ignoring entries with a `pull_request` field
- Follow the `Link` header for pagination
- Codex had only 9 stable releases among its latest 100, so its first load needs several pages
- 100 Codex releases were a 33 MB response, because every release lists its files. The collector requests 20 per page for Codex and 50 for other tools
- Releases are ordered by creation, not publication. One Copilot release was published 13 days after creation, so daily reconciliation reads 30 days again
- First issue load: `GET /search/issues` with `created:>=`, because the issue list cannot filter by creation date. Its separate limit is 30 requests/minute with a token and 10 without

### 5.2 Other sources

| Source | URL | Use and limitations |
| --- | --- | --- |
| npm tags | `https://registry.npmjs.org/-/package/{package}/dist-tags` | Channels for Claude Code, Codex, Copilot CLI and Gemini CLI. Allow-list the tags used |
| Cursor changelog | `https://cursor.com/changelog/rss.xml` | 50 entries from April to December 2026. Only 2 links contained a version |
| Copilot changelog | `https://github.blog/changelog/label/copilot/feed/` | Redirects to the unfiltered feed on `blog.github.com`. Filter by category `Copilot`. The short window means entries can be missed if not polled |
| Devin Desktop | `https://docs.devin.ai/desktop/changelog.md` | Later phase |
| Antigravity App | `https://antigravity.google/docs/changelog.md` | Later phase. 1 MB file covering four products |

Claude Code's npm `stable` tag was 2.1.352 while `latest` was 2.1.358. Showing both is useful because it is the vendor's own conservative channel.

Cursor's download page shows minor versions up to 3.37, but it is an undocumented HTML structure. Do not scrape it.

### 5.3 Official status

| Tool | Summary URL | Components |
| --- | --- | --- |
| Claude Code | `https://status.claude.com/api/v2/summary.json` | `Claude Code` |
| Codex | `https://status.openai.com/api/v2/summary.json` | `CLI`, `VS Code extension`, `Codex API` |
| Copilot | `https://www.githubstatus.com/api/v2/summary.json` | `Copilot`, `Copilot AI Model Providers` |
| Cursor | `https://status.x.ai/api/compat/summary.json` | `IDE`, `Third-party Model Providers` |
| Devin Desktop | `https://www.devinstatus.com/api/v2/summary.json` | `Desktop Agent`, `Desktop Tab` |

`status.cursor.com` redirects to the xAI page. OpenAI's incident list has no component data, so use its summary for current state.

**Access verification, 1 January 2027.** Only sources with documented automated access are enabled:

| Tool | Enabled | Evidence |
| --- | --- | --- |
| Claude Code | Yes | `status.claude.com/api` documents this URL for programmatic use. The component has the product's name |
| Copilot | Yes | `www.githubstatus.com/api` documents this URL for programmatic use. The component has the product's name |
| Codex | **No** | The URL works but is not documented. The page provider documents `/api/v1/summary` instead, which lists only active incidents |
| Cursor | **No** | The URL is not documented, and `robots.txt` disallows `/api/`. The component `IDE` does not name Cursor, although `status.cursor.com` redirects to this page |

The `robots.txt` files of the two enabled pages also disallow `/api/`. Their explicit API documentation is treated as permission. This is an interpretation, not legal advice.

A disabled source is not collected, and its coverage is `unavailable`. To enable it, obtain permission or documentation, then set `isAccessVerified` in the registry.

### 5.4 Rejected sources

- **Cursor forum:** terms state that users may not automate access or monitor the forum, except for public search engines. Ask Cursor for permission if this data becomes important.
- **Copilot issues in `microsoft/vscode`:** mixed with the editor's own issues. Reconsider later.
- **`learn.chatgpt.com` changelog feed:** 4.6 MB and covers all ChatGPT products. GitHub Releases is better.

## 6. GitHub access

### 6.1 Is unauthenticated access enough?

| Use | Enough? | Reason |
| --- | --- | --- |
| Phase 2B development | Yes | Small samples and recorded responses fit in 60 requests/hour |
| Production steady state | Only on paper | About 20 to 25 requests/hour for the six repositories. Render shares outbound IPs between customers. A VPS normally has its own IP, which is better but leaves little room for retries |
| First 30-day load | No | More than 100 pages for Claude Code and Codex together |

**Conclusion:** use a token in production. It raises the limit to 5,000 requests/hour, and GitHub documents that `304` responses are free only for authorized requests. If the token is missing, GitHub collection stays off and reports it.

**Rate-limit rules (implemented):**

- Send GitHub requests one at a time and use stored ETags.
- Wait for `Retry-After`. When no requests remain, wait for the reset time.
- Otherwise wait at least one minute after a limit error, increasing after each further failure.
- Pause optional work below 20% of the allowance. Reconciliation stops first.
- Store the next allowed time, so a restart does not ignore it.

### 6.2 Token type and creation

**Type:** fine-grained personal access token. **Permissions:** none. GitHub states that these tokens always include read-only access to public repositories.

1. Sign in to GitHub as `lidasoftwarenet-hash`.
2. Open **Settings > Developer settings > Personal access tokens > Fine-grained tokens** and choose **Generate new token**.
3. Name: `lida-ai-dev-radar-production`.
4. Expiration: a fixed date of 366 days or less. Add a calendar reminder two weeks earlier.
5. Resource owner: `lidasoftwarenet-hash`.
6. Repository access: public repositories, read-only. Do not select private repositories.
7. Add no repository or account permissions, then generate the token.
8. Store it as `AI_RADAR_GITHUB_TOKEN` in the collector's environment only. On a VPS, use a root-owned file with mode `600`, loaded by systemd.
9. Do not paste it into chat, source files, issues, the website or the public backend's settings.

To rotate it, create a new token, replace the stored value, confirm collection is healthy, then revoke the old one. The 5,000/hour allowance is shared with other use of the same account.

## 7. Hosting, schedules and costs

### 7.1 Last known infrastructure

Reported by the owner and **not verified**: Vercel frontend, Render backend previously on the Free plan, PostgreSQL on an existing VPS. Current plans, VPS resources, operating system and PostgreSQL version are unknown.

AI Status recorded 288 checks on both 30 and 31 December, so the backend stayed awake. Website analytics requests can keep a free service awake, so this does not prove a paid plan.

### 7.2 Collection intervals

| Job | Default | Setting |
| --- | ---: | --- |
| Releases and channels | 30 minutes | `AI_RADAR_RELEASES_INTERVAL_MINUTES` |
| New issues | 60 minutes | `AI_RADAR_NEW_ISSUES_INTERVAL_MINUTES` |
| Issue updates | 60 minutes | `AI_RADAR_ISSUE_UPDATES_INTERVAL_MINUTES` |
| Official status | 10 minutes | `AI_RADAR_SERVICE_STATUS_INTERVAL_MINUTES` |
| Changelogs | 60 minutes | `AI_RADAR_CHANGELOGS_INTERVAL_MINUTES` |
| Reconciliation | 1,440 minutes | `AI_RADAR_RECONCILIATION_INTERVAL_MINUTES` |

- Values from 5 to 10,080 minutes are accepted. Invalid values are reported, not replaced silently.
- One GitHub request sorted by update time returns both new and changed issues. It runs at the shorter of the two issue intervals.
- A scheduler starts the collector every 5 minutes. The collector runs only the jobs that are due, based on stored state, then exits.
- Data is labelled stale after two missed intervals.

### 7.3 Architecture comparison

| | A. Inside NestJS on Render | **B. Scheduled process on the VPS** | C. Separate Render service | D. Render Cron Job |
| --- | --- | --- | --- | --- |
| Added monthly cost | $0, or $7 if an upgrade from Free is needed for reliability | **$0** | From $7 | From $1 |
| Process isolation | None | **Full from the backend.** Shares the VPS with PostgreSQL | Full | Full |
| Schedule reliability | Poor if the service sleeps | **Good, if the VPS is maintained** | Good | Good |
| Resource effect | Uses the health tracker's memory and event loop | Uses VPS memory and CPU. Can be capped | Own resources | Own resources |
| Writer access to the database | From the public backend, over the internet | **Local only** | Over the internet | Over the internet |
| GitHub token location | Public backend | **VPS only** | Render | Render |
| Outbound IP | Shared | Normally dedicated | Shared | Shared |
| Operational work | Lowest | Highest: updates, logs, deployment | Low | Low |
| Main failure risk | Affects existing applications | VPS or disk failure also affects the database | Extra service | Startup on every run |

**Recommendation: B, with systemd timers.** It is the only option with process isolation and no added recurring cost, and its writer password never leaves the VPS. The Render backend keeps only reader access.

Choose systemd over cron because it prevents overlapping runs, keeps logs and can limit memory, CPU and run time. If the VPS already runs containers, a scheduled container with the same limits is equally suitable.

Suggested starting limits: 256 MB memory, 25% of one CPU, 10 minutes per run, a dedicated unprivileged user, and a random delay of up to 30 seconds. On the Windows development machine, a live first run peaked at 173 MB and took 54 seconds. A later short run peaked at 83 MB. Measure again on Linux before setting the final limit.

**Fallback: D**, which costs at least $1/month and needs approval. Use it if the VPS has too little capacity or no regular maintenance. The code supports either option.

### 7.4 VPS checks before approval

Run these read-only commands on the VPS. Share only the results, without passwords or public addresses.

```sh
nproc; free -m; df -h; uptime
cat /etc/os-release; systemctl --version | head -1; docker ps --format '{{.Names}} {{.Status}}'
ss -ltn; node --version
```

```sql
SHOW server_version; SHOW max_connections; SHOW ssl; SHOW password_encryption;
SELECT count(*) FROM pg_stat_activity;
SELECT datname, pg_size_pretty(pg_database_size(datname)) FROM pg_database;
SELECT rolname, rolsuper FROM pg_roles WHERE rolcanlogin;
```

| Requirement | Minimum (starting assumption) |
| --- | --- |
| Free memory under normal load | 1 GB |
| Free disk | 5 GB, and below 80% used |
| Free PostgreSQL connections | 20 |
| PostgreSQL | A supported version with `scram-sha-256` passwords |
| TLS | Enabled, with a certificate that matches the host used by Render |
| Backups | Recent, and restored successfully at least once |
| Access rules | Writer allowed only from the VPS. Reader allowed only over TLS and only to the Radar database |

Restricting PostgreSQL to Render's outbound ranges reduces exposure, but other Render customers share those ranges. It does not replace strong passwords and TLS.

### 7.5 Cost summary

Expected added cost with option B is **$0/month**. GitHub, npm, feeds, status pages and the static frontend add no expected charge. If Render is still on Free, the API can take about a minute to wake, but collection continues on the VPS. The frontend must handle that delay with cached data and a clear loading state.

**Storage estimate (assumption):** about 400 new issues per day at 1 KB each for 180 days is about 75 MB, or roughly 150 MB with indexes.

## 8. Application design

### 8.1 Data flow

```text
Official sources -> Collectors -> Mappers -> Classifier -> ai_dev_radar schema
                                                                 |
Browser (preferences in localStorage) <- read-only API <---------+
```

Visitors never trigger provider requests.

### 8.2 Backend structure

```text
src/ai-dev-radar/
  ai-dev-radar.module.ts          reader connection and health route
  radar-logger.ts                 safe failure descriptions
  configuration/                  environment, intervals, provider registry
  database/                       data source, connection lifecycle, isolation check
  http/                           outbound requests, rate-limit waits
  parsers/ mappers/               RSS parsing, conversion of provider data
  repositories/                   source state and stored data
  entities/                       six tables
  migrations/                     001-roles-and-schema.sql, 002-tables.sql
  collectors/                     one collector per source type, plan, runner
  collect.ts                      standalone command
  controllers/ services/ dto/     health endpoint
  tests/
  README.md                       settings and administrator procedure
```

- All collector code is independent of NestJS. A test enforces this, so the same code can run on the VPS, in a container or as a Render Cron Job.
- The module imports nothing from other application modules. A test enforces this too.
- Each tool and source pair has its own lease, cursor and failure count.
- Issues are read from the oldest update to the newest. Each page and its cursor are stored together, so an interrupted run continues without gaps. Runs overlap by 3 minutes, and repeated runs update existing rows.
- The first load covers 90 days of releases and 30 days of issues by **creation date**, in small resumable batches.

### 8.3 Classification

**Kind:** `bug`, `regression` or `other`, using labels, GitHub issue type and template fields. Issues of kind `other` are not stored.

Kinds come from mapped labels, GitHub issue types and, for Cline, one template heading.

| Evidence level | Rule | Display text |
| --- | --- | --- |
| `reported` | Default | User report, unconfirmed |
| `reproduced` | Mapped reproduction label. None is mapped yet | Labelled as reproduced |
| `acknowledged` | Mapped maintainer signal | Acknowledged by maintainers |
| `fixed` | Closed as completed **and** referenced in release notes | Fix referenced in version X |

- A closed issue is not automatically fixed.
- A version is attributed only from a version field in the issue template, not from any number in the text.
- Every result stores its rule and links to its source.
- The version must also be a stored release of the tool. Otherwise it stays empty. Gemini CLI has no version field.
- A fix reference must be in a line about a fix, name the same repository, and come from a release published after the issue was created.
- Labels applied by bots do not raise the evidence level. In a sample of six Claude Code issues, bots applied `has repro` and `regression`. In three Cline issues, people applied `Investigation Needed`, which is mapped to `acknowledged`.

### 8.4 Version signals

Radar shows signals with their inputs. It never calls a version stable, safe or recommended.

| Signal | Starting rule |
| --- | --- |
| Too early | Less than 48 hours old |
| Superseded quickly | Replaced by a newer stable version within 24 hours |
| Elevated reports | At least 5 attributed regressions and twice the median of the previous 5 stable versions |
| No unusual signal | No rule above applies and there is enough data |
| Not enough data | Fewer than 3 earlier versions, or no issue source |

Reports count if they were created within 7 days of the release and are not duplicates, so older versions do not gain reports only through age. Versions released before issue collection began have no counts.

**Current limit:** only Claude Code labels regressions. The other tools show "Not enough data" unless one of the first two rules applies. Their bug counts are available separately.

Rules are evaluated in this order, except "Not enough data", which overrides "Elevated reports" and "No unusual signal". Thresholds are assumptions to tune with real data. Tools are never ranked against each other, because popular tools naturally receive more reports.

### 8.5 Database schema

The reviewed migrations in the backend repository are the source of truth:

| Table | Purpose |
| --- | --- |
| `releases` | Releases and changelog entries. `version` can be empty, so Cursor never receives an invented version |
| `channel_changes` | History of npm channels such as Claude Code `stable` |
| `issues` | Classified public issues, without bodies, comments or author names |
| `service_status_changes` | Periods of official service status |
| `daily_signals` | Daily version signals. Counts can be empty when issue data is unavailable |
| `source_state` | Cursor, page, ETag, lease, next allowed request and failure count per source. Also stores waiting periods per host |

**Retention:** stable releases, channel changes, status changes and daily signals are kept. Pre-releases are deleted after 90 days, and issues 180 days after their last update.

### 8.6 API

Base path `/api/ai-dev-radar`, GET only, `Cache-Control: public, max-age=60` on success.

| Endpoint | Parameters |
| --- | --- |
| `/overview` | None |
| `/timeline` | `tool`, `type` (`release`, `service_status`), `includePrerelease`, `cursor`, `limit` |
| `/tools/:toolId/releases` | `includePrerelease`, `cursor`, `limit` |
| `/tools/:toolId/issues` | `kind`, `evidenceLevel`, `version`, `state`, `cursor`, `limit` |
| `/tools/:toolId/compare` | `from`, `to` |
| `/health` | None |

`limit` defaults to 30, with a maximum of 100. Lists return `{ "items": [], "nextCursor": null }`. The issue list also returns `coverage`, so an empty list is not mistaken for zero reports. Comparisons contain at most 100 releases and 100 fixes.

`/overview` returns `{ "tools": [] }`. One tool (values show the format):

```json
{
  "id": "cursor",
  "name": "Cursor",
  "notice": null,
  "coverage": {
    "releases": "changelog_only",
    "prereleases": "unavailable",
    "issues": "unavailable",
    "serviceStatus": "unavailable"
  },
  "latestRelease": {
    "version": null,
    "title": "Example changelog entry",
    "publishedAt": "2026-12-07T00:00:00.000Z",
    "sourceUrl": "https://cursor.com/changelog"
  },
  "channels": {},
  "signal": { "code": "not_enough_data", "bugReports": null, "regressionReports": null, "evaluatedOn": null },
  "serviceStatus": null,
  "sources": [
    {
      "type": "rss_changelog",
      "lastSuccessAt": "2027-01-01T07:45:00.000Z",
      "isStale": false,
      "reason": null
    }
  ]
}
```

Unavailable counts are `null`, never `0`.

| Error code | HTTP status |
| --- | ---: |
| `INVALID_REQUEST` | 400 |
| `TOOL_NOT_FOUND`, `VERSION_NOT_FOUND` | 404 |
| `COMPARISON_NOT_SUPPORTED` (tool without versions) | 422 |
| `RADAR_UNAVAILABLE` (disabled, database down or no data yet) | 503 |

Errors use `{ "statusCode": 404, "code": "TOOL_NOT_FOUND", "message": "…" }`. A Radar-only exception filter provides this, so other endpoints are unaffected.

### 8.7 Frontend

1. "Since your last visit": new releases, regressions and referenced fixes
2. Tool cards: version or latest entry, age, signal, status, coverage and freshness
3. Timeline with tool and type filters
4. Tool detail: releases, issues and version comparison
5. Static methodology and limitations, readable without JavaScript

**Personal preferences** stay in `localStorage` under `lida_ai_dev_radar_v1`: followed tools, installed versions, pre-release visibility, theme and last visit. Entering an installed version enables "3 releases behind". This is not offered for Cursor.

**Theme:** AI Status is dark only, and the site has no shared theme switch. Radar starts from AI Status's layout and dark palette, adds a light palette, follows the system setting by default and offers its own toggle. Shared navigation and footer keep their current look in both modes.

**Safety:** external text is inserted as text, never HTML. Links must use `https` and an expected host.

### 8.8 Monitoring

- `/overview` shows each source as current, stale or failing, without internal error details. `/health` contains only the connection state.
- Logs record job start, completion, counts, duration and failures by tool and source. Tokens are never logged.
- Warnings are logged after three consecutive failures, below 20% GitHub allowance, and above 80% of the storage limit. The storage warning is not implemented, because no limit has been decided.
- No automated alerts are included. Adding an external uptime check needs approval.

## 9. Website integration

| Area | Planned change |
| --- | --- |
| Application | `tools/ai-dev-radar/index.html`, `app.js`, `style.css`, using `?v=1` asset versions |
| Use-case page | `usecase-ai-dev-radar.html`: how to decide when to update an AI coding tool |
| Homepage card | One card beside AI Status in `index.html` |
| Homepage search | One `ITEMS` entry in `index.html` |
| Catalog | `tools/toolSList/tools.json`, category `AI & Coding Assistants`, pricing `Free` |
| Main navigation | No new item. The page uses `active="projects"` like AI Status |
| Footer | "AI Dev Radar" under Tools in `components/site-footer-v2.js` |
| Related tools | Links between Radar, AI Status, AI Model Selector and Dev News |
| SEO | Unique title and description, canonical, matching `og:url`, Open Graph and Twitter tags |
| Structured data | `WebApplication` and `BreadcrumbList` on the tool, `TechArticle` and `BreadcrumbList` on the article. No ratings |
| Discovery | Both pages in `sitemap.xml` and `llms.txt` |
| Analytics | Existing `analytics.js` and Vercel script. No new tracker or custom events |
| Privacy page | Check that the browser storage text covers Radar preferences |
| Sharing | Reuse `tools/shared-components/share-button.js` |
| Deployment | No expected change to publishing. `vercel.json` only turns off the preview for the plan branch |
| Validation | SEO audit, catalog validator and existing site tests |

- Preferences, including installed versions, are not sent to analytics.
- Existing page-view data includes an anonymous visitor ID, which can measure returning visits. Its consent position should be reviewed with the open advertising privacy items.
- Omit the homepage "used this month" badge. Existing values are generated from a random range and are not measurements.

**Positioning:** AI Status answers "Is the API down?". Radar answers "What changed, and are people reporting problems?". Dev News covers general technology stories.

## 10. Advertising preparation

| Page | Assessment |
| --- | --- |
| `/usecase-ai-dev-radar` | **Prepare one placement.** Original article with enough independent text. Use existing category `LIDA_ARTICLES`, before the methodology section |
| `/tools/ai-dev-radar` | **Keep ad-free for now.** A later position could use `LIDA_DASHBOARDS`, in the explanation below the dashboard, after layout and policy review |

- Reuse the existing article unit. Create no AdSense units.
- Leave `ADS_ENABLED` and `CMP_AND_DASHBOARD_READY` set to `false`.
- Adding the placement changes the totals to 29 pages and 32 positions, with 22 in `LIDA_ARTICLES`. Update the inventory, `ADSENSE_SETUP.md` and the assertions in `tests/adsense.test.mjs` together.
- Once registered, the placement becomes eligible if both global flags are enabled later. Include it in that activation review, or disable it there.

## 11. Security review

| Area | Requirement |
| --- | --- |
| Credentials | Complete the private production security checklist first. Radar always uses new, dedicated credentials |
| Public backend | Reader URL only. No writer password or GitHub token |
| Collector | Writer URL and token, in a file readable only by root and loaded by systemd. No access to the main application's settings |
| Database connections | Limited roles and verified TLS for remote connections |
| Outbound requests | Fixed hosts from the registry, limited redirects, timeouts and size limits |
| Public API | Read-only, validated input, parameterized queries, no refresh endpoint |
| Frontend | No secrets, text-only rendering, checked links |
| Privacy | No Radar accounts, issue authors or issue bodies |
| Repository | Placeholder values only |

GitHub's terms do not explicitly address displaying issue metadata on another site. Radar links to the source, stores little and should honor removal requests. This is not legal advice.

## 12. MVP scope

Included: seven tools, releases, available channels, classified issues where permitted, signals, service status, comparison, last-visit summary, local preferences, light and dark mode, companion article.

Not included: active ads, accounts, email or push alerts, LLM summaries, sentiment, Cursor issues, VS Code Copilot issues, tool rankings, Devin Desktop and Antigravity App.

## 13. Phases and acceptance criteria

Tests listed below are authorized when you approve the corresponding phase.

### Phase 2A: foundation (completed)

- [x] Work started from a clean, current backend checkout
- [x] The migrations create only the three Radar roles and `ai_dev_radar` objects
- [x] Radar roles are denied access to application tables and structure changes
- [x] The real backend starts and existing endpoints work with Radar disabled, unreachable, available or over-privileged
- [x] `AI_RADAR_ENABLED=false` prevents Radar connections
- [x] Main and Radar connections do not change the Radar schema automatically
- [x] Collector errors and timeouts are contained

| Check on 1 January 2027 | Result |
| --- | --- |
| Radar tests, including PostgreSQL 17 | 23 of 23 passed |
| AI Status tests, including PostgreSQL 17 | 12 of 12 passed |
| Website tests | 24 of 24 passed |
| SEO audit | 0 errors, 0 warnings |
| Catalog | 0 errors, 1 known warning |
| Backend build | Passed |

These ran on Windows with a disposable database. Nothing was tested on Render or the VPS. The only changes to existing backend files are the module registration in `src/app.module.ts` and one test command in `package.json`.

### Phase 2B: collection (completed)

- [x] A standalone collector runs due jobs once and exits with a clear result
- [x] All seven tools collect every source marked available in section 4
- [x] Repeated runs create no duplicates, and interrupted loads resume
- [x] Two collectors cannot process the same source together
- [x] One failing source does not affect others
- [x] Rate-limit rules in section 6.1 are tested, including restart during a waiting period
- [x] Alpha, preview and nightly versions are never shown as stable
- [x] Cursor entries without a version remain without one
- [x] No transaction is open during an outbound request
- [x] The token does not appear in logs or responses
- [x] Peak memory and run time are measured during the first load
- [x] AI Status tests still pass
- [x] No production schedule is enabled without separate approval

| Check on 1 January 2027 | Result |
| --- | --- |
| Radar tests, including PostgreSQL 17 | 58 of 58 passed |
| AI Status tests, including PostgreSQL 17 | 12 of 12 passed |
| Backend build | Passed |
| Live first run without a token | 25 jobs succeeded, 1 partial, 11 waiting for limits, 0 failed |

Limits of this evidence:

- The live run used a disposable local database on Windows. Nothing ran on the VPS or Render.
- Without a token, GitHub allowed only part of the first load: four of 30 days of Claude Code issues, and no history for the other five repositories. The complete load is covered by recorded responses only.
- Token access, scheduled repetition over several days and systemd were not tested.

### Phase 3: classification and API (completed)

- [x] A review of up to 50 issues per repository finds at least 90% precision for `regression`
- [x] Each classification stores its rule and source link
- [x] A closed issue without release evidence is never shown as fixed
- [x] Missing coverage is `null` or `unavailable`, never zero
- [x] Every endpoint, limit and error matches section 8.6
- [x] API requests never trigger provider requests

| Check on 1 January 2027 | Result |
| --- | --- |
| Radar tests, including PostgreSQL 17 | 74 of 74 passed |
| AI Status tests, including PostgreSQL 17 | 12 of 12 passed |
| Backend build | Passed |
| Regression review | At least 45 of the 50 newest Claude Code issues with the label report something that worked before |

Only Claude Code has a regression label, so no other repository was reviewed for regressions. Signal thresholds have not been tuned with a complete issue history, which needs the GitHub token. A replay of captured real responses succeeded, but showed one weakness: earlier versions that were replaced quickly collect few reports, which lowers the median and can make a long-lived version look elevated. Review this before publishing signals.

### Phase 4: frontend (built, not published)

- [x] Works at 360 px width, by keyboard, and in light and dark modes with WCAG AA text contrast
- [x] Loading, empty, stale, offline and partial failure states are distinct
- [x] Blocked `localStorage` does not break the page
- [x] Last-visit results are correct for first, same-day and later visits
- [x] HTML inside external text is displayed as text
- [x] Every release, issue and status links to its source
- [x] All integration points in section 9 are complete, except that sharing uses the navigation's share bar
- [x] SEO audit and catalog have 0 errors, and site tests pass
- [x] No ad code is present in the published pages, and both global flags remain `false`
- [ ] The production Radar API works. **Required before merging**, because the pull request publishes links to the page

The page was tested in Chrome with recorded data, and with the real Radar module and a local database. Other browsers and screen readers were not tested.

### Phase 5: expansion

- [ ] Devin Desktop and Antigravity App show correct releases from official changelogs
- [ ] A changed page format marks the source as failed and keeps earlier data

Later candidates: RSS output, indexable page per tool, Copilot in VS Code.

## 14. Dependencies and release order

No packages were added in Phases 2A, 2B and 3.

1. Complete the private production security checklist
2. Verify Render and the VPS, then approve the collector location
3. Back up PostgreSQL, then create the Radar database, roles and tables
4. Deploy the backend with Radar disabled and confirm existing applications
5. Enable the reader connection
6. Run the collector manually, review the data, then enable its schedule
7. Publish the website pages and links

To roll back, disable the collector schedule and set `AI_RADAR_ENABLED=false`. Keep the data. Vercel preview domains are blocked by CORS, so use recorded responses or local port 5500 for frontend testing.

## 15. Known risks

| Risk | Mitigation |
| --- | --- |
| User reports mistaken for confirmed bugs | Evidence levels, wording and source links |
| Shared process or server failure | Controls in section 3, separate collector, disabled first deployment |
| Free API hosting sleeps | Collector runs elsewhere, browser cache, freshness labels |
| VPS is not maintained or fills up | Checks in section 7.4, process limits, retention, Render Cron fallback |
| Labels, feeds or terms change | Strict parsing, failed state, periodic source review |
| Products renamed or retired | Registry flag and quarterly review |
| Token expires | Health state and renewal reminder |
| Limited search visibility for live data | Static explanation and companion article |
| Uneven coverage disappoints Cursor users | Clear coverage notice |

## 16. Readiness

| Item | State | Blocks |
| --- | --- | --- |
| Phase 2A code and tests | Complete, awaiting owner review | |
| Phase 2B and 3 code and tests | Complete, awaiting owner review | |
| Codex and Cursor status sources (section 5.3) | Disabled until access is verified | Only these two status displays |
| Storage limit for the warning in section 8.8 | **Undecided** | |
| Private production security checklist | **Owner** | Every production step |
| Render plan and automatic deployment setting | **Unknown, owner** | Backend merge timing and production API expectations |
| VPS capacity, maintenance and backups | **Unknown, owner** | Collector location |
| PostgreSQL version and TLS | **Unknown, owner** | Production database setup |
| GitHub token | Procedure ready | Production issue collection |
| Signal thresholds | Review with a complete issue history | Launch of issue signals |

### Decisions needed

1. Approve option B, subject to the VPS checks in section 7.4?
2. Approve a dedicated `ai_dev_radar` database on the existing server?
3. Approve the Phase 4 pull request after the production API works?

**Recommendation:** review Phases 2B and 3, then start Phase 4 locally while the production requirements are verified.
