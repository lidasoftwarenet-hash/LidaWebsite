# Platform refinement: report and pull request text

Branch `feat/platform-refinement`, based on `main` at `2f4f78c`. Nothing was merged or deployed.
Screenshots are in `tests/screenshots/platform-refinement/`. Neither they nor this file are published.

## Summary

- One header and one footer now serve the homepage, catalog, articles, tutorials and policy pages.
- The homepage leads with search, then the AI workspace, developer tools by category, quick help, the directory, learning, extensions and other projects.
- Search covers every page in the sitemap. Before, it skipped articles, guides and tutorials.
- The catalog lists LiDa tools first and labels every directory entry with its maker.
- `/guides` is now the Learning Center and links to every use case article.

## Structure

| Area | Before | After |
|---|---|---|
| Header | Three live designs: shared, copied into tutorials, logo only on articles | One: Tools, AI Tools, Learn, Dev News, Services, About |
| Use case articles | 29 pages, linked only from their own tool | All listed in the Learning Center and in search |
| Catalog | LiDa and third-party tools mixed, no ownership shown | "Built by LiDa" by category, then the directory |
| Guides and tutorials | Same five tutorials listed twice, no articles | Learning Center groups tutorials, articles and career resources |
| Footer | No grouping by purpose | Developer tools, AI tools, Learning, Company, Other projects, legal |

Routes, canonical URLs and redirects are unchanged.

## Problems fixed

- `/guides` threw a JavaScript error on load.
- `/tutorials` scrolled sideways by 170px on phones.
- The "Press /" hint on the homepage did nothing. It now opens search.
- Search linked to the wrong LinkedIn address.
- The catalog showed an invented file size on each card, its favorites button did nothing, and "Newest" was only file order.
- The logo and icon were 1 MB files. They are now 11 KB and 31 KB where the header, footer and browser tab use them.
- The About and Engineering pages said there was no tracking and no ads. They now mention page-view analytics, the LiDa backend and planned advertising that is off.

## Measurements

Median of three local runs in Chromium, before → after. Lower is better.

| Page | Main content shown (ms) | Layout shift | Accessibility rules failing (axe) |
|---|---|---|---|
| Home, desktop | 644 → 484 | 0.004 → 0.002 | 3 → 1 |
| Home, mobile | 640 → 492 | 0.015 → 0.019 | 3 → 1 |
| Catalog, desktop | 960 → 276 | 0.063 → 0.000 | 3 → 0 |
| Catalog, mobile | 468 → 220 | 0.094 → 0.000 | 3 → 0 |
| Learning Center, desktop | 408 → 232 | 0.010 → 0.012 | 2 → 0 |
| Engineering, desktop | 428 → 352 | 0.628 → 0.011 | 2 → 0 |
| Article, desktop | 144 → 184 | 0 → 0 | 1 → 0 |
| Interview preparation, desktop | 484 → 528 | 0.015 → 0.002 | 5 → 4 |

The homepage's remaining contrast failure includes the usage badges, which were excluded from this work.

## Checks

- 139 tests in `tests/` pass, and so do the tool test suites and the catalog validator, with one exception below.
- SEO audit: 97 public pages, 76 sitemap URLs, 0 errors, 0 warnings. The live audit was not run.
- The production build succeeds on a clean copy.
- All 76 sitemap pages load at 1440px and 390px. All 253 internal link targets respond.
- Search, keyboard use, menus, catalog filters and saved items were checked in Chromium. All except saved items were also checked in Firefox and WebKit. WebKit's Tab key skips links in this test setup, on `main` too, so link focus order is confirmed only in Chromium and Firefox.
- `tools/mcp-blueprint-generator/generator.test.js` fails 1 of 4 tests. It fails the same way on `main`.

## Counters, privacy and ads

- All 20 usage badges, their values and the homepage statistics match `main` when compared at the same time. The counter script is unchanged.
- The badges take their values from the source order of the cards. The source order is therefore unchanged, and named slots set the displayed order. Browsers without declarative shadow DOM show the source order.
- No new external hosts, analytics, events, ad placements or consent changes. The catalog and homepage contact one fewer host each.
- AI Cost Lab still makes no external requests, and its files were not changed.
- Authentication and private pages were not changed. Search contains only sitemap pages and contact links.

## Needs an owner decision

1. **Duplicate homepage cards.** PaletteForge and Environment Variable Validator each appear twice. Removing a copy would remove a usage badge and change the values of later ones, so both stay.
2. **Usage badges are generated, not measured.** The two copies of each tool show different numbers. Nothing was changed.

## Existing problems, not fixed

- `/tutorials/prompt/guardrails`: a syntax error stops the page's main script, so its interactive parts do not work.
- PromptPilot, JSON to Zod, AI Code Diff, Timestamp Converter, Git Cheat Sheet and Jenkins Visualizer each log a "null" JavaScript error on load.
- Sideways scrolling at 390px: System Graph App (212px), MCP tutorial (66px, was 150px), API Data (60px), Timestamp Converter (44px), PaletteForge (36px), guardrails (1px).
- `/book` has no main heading. Interview preparation and Environment Variable Validator have unlabeled form fields.
- `/virtual-team-kit` links to a `#pricing` section that does not exist.
- Eleven pages keep their own header: AI Cost Lab, Virtual Team Kit, the learning roadmap, JSON Formatter, System Graph Visualizer, the four extension pages, Benzodiazepines Tracker and the eBook introduction.

## Possible cleanup, nothing deleted

`components/site-nav.js` and `.css`, `migrate.js`, `clean.js`, `clean_js.js`, `nav-preview.html`, `footer-preview.html`, `scratch_*`, `test_script*.js`, `old`, `toolsai-hallucination-spotter*`, `tools/gitCheat/git-cheat-backup.html`, `tutorials/mcp.html`, `tools/toolSList/logo.png`, the `.DS_Store` files, and outdated paths in `tools/toolSList/validate-catalog.js`.

🤖 Generated with [Claude Code](https://claude.com/claude-code)
