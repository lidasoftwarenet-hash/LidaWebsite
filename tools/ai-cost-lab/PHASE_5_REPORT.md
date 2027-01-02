# LiDa AI Cost Lab: Phase 5 release candidate

2 January 2027, branch `feat/ai-cost-lab-prototype`. Nothing is merged or released. Ads are off and no check is scheduled.

## 1. Owner decisions before Phase 6

1. Approve the release, the article text and the preview.
2. Decide whether to ship with the untested areas in section 8.
3. Before ads are ever activated, decide how to protect saved stacks (section 5).

## 2. Phase verification

| Phase | Area | Status |
| --- | --- | --- |
| 1 | Plans, costs, included credits, overlap, saved state | Implemented and verified |
| 1 | Pull the Plug: limit, outage, cancellation and five reactions | Implemented and verified |
| 2 | Agent Lab, Token Lab, cache rules, missing prices | Implemented and verified |
| 2 | Subscription and Scenario Labs | Implemented and verified |
| 3 | Patch bay, themes, phones, keyboard use | Implemented and verified |
| 4 | Workflow, ROI and Team Labs, Monthly Checkup | Implemented and verified |
| 4 | Budget Optimizer | Incorrect wording when a price was missing. Corrected and verified |
| 4 | Price check | Implemented and verified. Scheduling intentionally deferred |
| 4.1 | PDF report, CSV, JSON backup and import | Implemented and verified |
| 5 | Homepage, search, catalog, footer, related links, article, metadata, sitemap, `llms.txt`, privacy policy, ad inventory | Implemented and verified on a local build |
| 5 | Entry measurement | Investigated. Intentionally deferred (section 4) |
| 6 | Production release | Intentionally deferred |

## 3. Problems corrected in this phase

| Problem | Correction |
| --- | --- |
| With a missing price, the optimizer called a stack within budget and showed an exact lowest cost | It says "at least" and states that the budget cannot be confirmed. The report says so too |
| The name in the header was a link to the same page, and pressing it erased an unsaved stack | It is no longer a link |
| Leaving the page lost an unsaved stack without a question | The browser asks first. Samples and saved stacks leave without a question |
| The page moved while it loaded (layout shift 0.19) | 0 after reserving the space |
| Links in the article tables had too little contrast | Corrected. axe reports nothing |
| The Phase 4 report said the optimizer adds one new tool | The limit is two |

## 4. Website integration

- Homepage card after AI Model Selector, without a usage number, and a global search entry.
- Catalog: 179 tools, 22 in AI & Coding Assistants. Shared footer link.
- Links from AI Model Selector, AI Dev Radar, AI API Status, PromptPilot and two articles.
- Article at `/usecase-ai-cost-lab` with worked examples. Tests compare its session table, sample totals and extra-usage figure with the engine.
- Both pages have a title, description, canonical address, social data and breadcrumbs. The tool has WebApplication data and the article has TechArticle data.
- The publishing exclusion and `noindex` are removed on this branch. Markdown files are still not published.
- The workspace has its own breadcrumb instead of the shared navigation, which loads analytics and external fonts.

### Analytics

The article uses the existing `/analytics.js`, so it counts article page views. The workspace has no analytics, so its visits are not measured.

| Option for measuring entries | Assessment |
| --- | --- |
| Search Console | Recommended first. Shows search clicks to the tool without any code. Does not show other visits |
| Aggregate request counts from the host | Counts page requests, including bots. Depends on the plan, which was not checked |
| A click event on the article and homepage | Needs a new event type. The current service stores page views, so a click would distort them |
| A redirect page in between | Not recommended. Slower, and worse for search and trust |

Article visits, clicks on the launch button and visits to the workspace are three different numbers.

## 5. Privacy and advertising

- The workspace policy is `default-src 'none'` with `connect-src 'none'`. In the browser check it requested only its own files from the site, and an entered amount appeared in no request and no address.
- The next page receives no referrer from the workspace.
- Saving is off until the visitor turns it on. Clear deletes the copy.
- **Saved stacks and other pages:** browser storage is shared by every page of the site. If a visitor turns on saving, scripts on other pages, such as analytics on the homepage and ads on articles, could technically read the saved stack. Nothing found in this project does so. A separate subdomain for the tool would close this gap.

The article has one prepared `LIDA_ARTICLES` placement before "What the numbers cannot tell you". `ADS_ENABLED` and `CMP_AND_DASHBOARD_READY` are `false`, and the article requested no ad script. The inventory now has 34 positions on 31 pages. The workspace is excluded.

Ads in the workspace are not recommended: an ad script could read the amounts on the page, and the page policy would have to be opened. To evaluate more revenue later, compare article visits and launch clicks first, then consider ads only on public pages.

## 6. Prices

The check read 61 official pages. Six needed a person, and all their listed prices matched the catalog, with these exceptions:

- Command A: no public price found on the Cohere pages. The catalog price is not confirmed.
- Qwen4-35B-A3B: seen only in an unverified summary.

Manual process: run `node scripts/check-ai-cost-lab-prices.mjs`, read each page it lists for a person, edit the catalog and its date, run the tests, and have a person approve the pull request. Do this once a month and before 12 January 2027, when Gemini 4 cache writes change. The change is already in the catalog. The GitHub workflow starts only by hand and is available after the merge.

## 7. Checks

| Check | Result |
| --- | --- |
| Repository tests | 148 passed, 0 failed |
| SEO audit | 97 pages, 76 sitemap addresses, 0 errors, 0 warnings |
| Catalog validation | 0 errors, 1 older warning about ids in `script.js` |
| Production build, in a separate copy | Succeeds. Both pages are published, Markdown files are not |
| Independent calculations | All values match. One speed limit missed, see section 8 |
| Chromium | Main flow, all labs, export and import, 320 to 1920 pixels |
| Firefox and WebKit | Main flow and export |
| axe, WCAG 2.2 A and AA | No findings in the workspace, labs, export and article. Workspace in both themes |
| Website journey on the built site | Homepage, search, workspace, unsaved data, saving, clearing, article |
| Slow connection test, 1.6 Mbit/s and 4 times slower processor | Largest content 3.8 s, layout shift 0, 47 files, 556 KB before compression |

| Calculation | Result |
| --- | --- |
| Sample stack, then with the credit claimed | $210, $130 |
| Limit reached, cancelled, upgraded | $210, $110, $310 |
| 50 calls with Claude Sonnet 5.6, cached and not cached | $0.88, $7.15 |
| 100 calls, cached and not cached | $2.21, $24.30 |
| Claude Pro billed yearly | $16.67 a month |

Screenshots: `tests/screenshots/ai-cost-lab/`. Sample PDF, CSV and JSON files: `tests/samples/ai-cost-lab/`.

## 8. Not tested, and known limits

- No real screen reader, physical phone, Excel or Google Sheets was used. WebKit on Windows is not Safari.
- Nobody outside the project has tested the tool.
- The optimizer needs about 1.3 seconds with 15 tools when free plans are allowed, and about 0.2 seconds without them.
- Providers rarely publish fixed limits, so the tool never predicts when one is reached.
- US dollars before tax. Six tools show letters instead of logos until permission is given.

Found elsewhere and not changed: the homepage usage counters, the AI Model Selector gaps listed in the Phase 4 report, and the catalog warning above.

## 9. Phase 6: release

Only after approval by the owner.

1. Repeat the price check if more than a week has passed.
2. Confirm that the pull request checks and the Vercel preview pass. Confirm that both ad flags are `false`.
3. Merge the pull request into `main`. Vercel then publishes the site.
4. Open `/tools/ai-cost-lab` and `/usecase-ai-cost-lab` on www.lidasoftware.online. Both must return 200, without `noindex` in the page or the `X-Robots-Tag` header.
5. Check the homepage card, search, sample stack, one export, and the browser's network panel.
6. Run `npm run seo:audit:live`.
7. In Search Console, submit the sitemap and request indexing for both addresses.

## 10. Rollback

1. Fastest: in Vercel, promote the previous production deployment.
2. Then revert the merge with `git revert -m 1 <merge commit>` in a pull request. For a squash merge, leave out `-m 1`.
3. Check that both addresses return 404 and that the homepage card is gone.

There is no database, server or stored visitor data to restore. Copies that visitors saved stay in their own browsers.
