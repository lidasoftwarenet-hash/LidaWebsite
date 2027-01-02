# Add LiDa AI Cost Lab

**Draft. Do not merge before the owner approves Phase 6.** Merging publishes the tool.

## What it does

AI Cost Lab adds up AI coding subscriptions and API costs, finds included credits, and simulates a tool reaching its limit, going offline or being cancelled. Advanced Mode has nine labs for sessions, tokens, plans, scenarios, workflows, budgets, return, teams and monthly checkups.

## Phases

Phases 1 to 4.1 were checked again. Phase 5 adds the website integration, corrects the budget wording when a price is missing, and protects unsaved stacks. Phase 5.1 makes the optimizer fast with large stacks, removes an unconfirmed price, and explains the limits of saved stacks. Details: `tools/ai-cost-lab/PHASE_5_REPORT.md`.

## Website and SEO

- Homepage card without a usage number, global search, catalog, footer and related links
- Article at `/usecase-ai-cost-lab`
- Titles, descriptions, canonical addresses, structured data, `sitemap.xml` and `llms.txt`
- The publishing exclusion and `noindex` are removed

## Prices

Plans and cache rules are in the tool. Model prices come from the AI Model Selector catalog. A missing price is never shown as zero. The price check starts only by hand and never edits or publishes.

**This also changes AI Model Selector:** Command A now has no price, because Cohere publishes none. Visitors see "Missing rate". Other models are unchanged.

## Privacy, exports and analytics

- The workspace has no analytics, ads or external files, and its policy blocks connections from scripts
- Saving is off by default. The page explains that other pages of the site could technically read a saved stack
- Exports: printable PDF report, CSV and JSON backup, all created in the browser
- The article counts page views with the existing script. Visits to the workspace are not measured. The report contains a proposal that needs approval

## AdSense

One prepared article placement. `ADS_ENABLED` and `CMP_AND_DASHBOARD_READY` stay `false`. The workspace is excluded.

## Tests

- 149 repository tests pass
- SEO audit: 97 pages, 0 errors, 0 warnings
- Catalog: 0 errors, 1 older warning
- Chromium from 320 to 1920 pixels. Main flow and export in Firefox and WebKit
- axe: no findings in the workspace, labs, export and article
- CSV files opened in Microsoft Excel 16 on Windows

## Limitations

- Not tested with a real screen reader, a physical phone, Google Sheets or Safari
- US dollars before tax

## Before release

- Owner approval of the tool, article, privacy policy text and preview

🤖 Generated with [Claude Code](https://claude.com/claude-code)
