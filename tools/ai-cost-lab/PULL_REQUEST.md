# Add LiDa AI Cost Lab

**Merging publishes the tool.** The owner merges by hand.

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
- The article counts page views with the existing script. Visits to the workspace are not measured. One page-view event is documented as a separate future pull request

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
- Providers rarely publish fixed limits, so the tool does not predict when one is reached
- Saved stacks are not isolated from other pages of the site. Decide how to protect them before ads are activated

## Rollback

1. Revert only this merge: `git revert -m 1 <merge commit>` in a pull request. For a squash merge, leave out `-m 1`.
2. If it is urgent, roll back to the previous production deployment in Vercel first. This also removes every change released after it.
3. Check that both addresses return 404 and that the other tools work.

There is no database, backend or server data to restore.

🤖 Generated with [Claude Code](https://claude.com/claude-code)
