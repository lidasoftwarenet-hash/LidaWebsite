# LiDa AI Cost Lab: Phase 1 to 4 report

State on 2 January 2027, branch `feat/ai-cost-lab-prototype`. Not merged, not deployed, not indexed.

## 1. Phase 1 to 3 verification

| Requirement | Found at the start | Now |
| --- | --- | --- |
| Simple and Advanced share one engine and state | Implemented and verified | Unchanged |
| Patch bay, cables, Pull the Plug, seven simulations | Implemented and verified | Unchanged |
| Same Work, Different Stack | Implemented but incomplete: one tool against another | Budget Optimizer compares whole stacks |
| Hidden Benefits Finder | Implemented but incomplete: Google Cloud credit missing | Added as information, never deducted |
| Monthly AI Checkup | Missing | Implemented |
| Official sources | Incorrect: one OpenAI link was gone, two GitHub links had moved | Corrected, and checked by a script |
| Dark default, three themes, unknown totals, needed work | Implemented and verified | Unchanged |
| Cables meet their plugs | Incorrect with reduced motion: they could start 96 px away | Corrected |
| Focus mode for complex stacks | Missing | A menu from five tools on wide screens, and the tool name everywhere |
| Explanation of cable thickness | Missing | One sentence below the board |
| Gross, credits and net apart | Implemented but incomplete | Shown as separate lines once a credit is claimed |
| Cache writes and reasoning tokens in Token Lab | Missing | Implemented |
| Context shortening, subagents with their own model | Missing | Implemented |
| Price age | Missing | A notice after 45 days and a stronger one after 90 days |
| Team reference cases R9 and R10 | Intentionally deferred | Implemented |
| Public article, LiDa navigation, advertising | Intentionally deferred | Still deferred |

## 2. Problems found and corrected during this phase

- The optimizer treated a Google plan and the Google API as independent backups.
- The optimizer card text overlapped its heading.
- The ROI chart drew lost time as $0. It now compares saved time with all costs, including checking and fixing.
- The lab menu was clipped between 800 and 940 pixels. Names and menus were cut off in Workflow Lab on phones.
- A button had a spoken name that differed from its visible text.

## 3. What works

| Area | Functions |
| --- | --- |
| AI Stack Builder | Nine catalog tools, up to six own tools, own prices, billing, frequency, essential work, needed work, main and backup tools, overlap, budget |
| Pull the Plug | Limit, outage, cancel, with switch, pay, upgrade or wait. A limit never changes the price |
| Hidden Benefits Finder | Credits with conditions. Nothing is deducted until it is marked as claimed |
| Budget Optimizer | Economy, Balanced and Resilient beside today, locked tools, four rules, reasons when nothing fits, save as a scenario |
| Agent Lab | Session, working day, month, year, each call, running total, parts, caching, retries, shortening, subagents |
| Token Lab | Input, cache reads and writes, output, thinking tokens, up to six models side by side |
| Subscription Lab | Searchable plans, yearly billing, discount, extra charges, credits, break-even, growth |
| Workflow Lab | Eight steps with tool, model, size and frequency, moving steps to another model, use as API spending |
| Scenario Lab | Up to ten scenarios, copies, plan, price, usage, outage, model, session and team changes, side by side |
| ROI Lab | Own numbers only, losses, break-even |
| Team Lab | Eleven team plans, seat types, minimums, pooled credits, heavy users, one developer more or fewer |
| Monthly AI Checkup | One saved copy a month, changes in cost, tools, usage and list prices, deletion |
| Export and import | PDF report, CSV files and a JSON backup with a check before import. See section 12 |

Saving is off until **Remember on this device** is on.

## 4. Calculation checks

Expected values were calculated separately from the application, with exact fractions.

| Case | Expected | Result |
| --- | --- | --- |
| R1 to R8, R11 to R13 from Phase 1 | See the tests | Match |
| R9 Claude Team, 3 Standard and 2 Premium | $325, $260 pooled credit | Match |
| R10 Claude Enterprise, 5 developers, 20 seat minimum | $400 | Match |
| Request with 12,000 read, 5,000 written and 3,000 thinking tokens | $0.0597 | Match |
| 50 calls, conversation shortened at 60,000 tokens | $0.8092 | Match |
| Main session and three subagents with 20 calls | $1.8298 | Match |
| ROI, 40 tasks, 30 minutes saved, 13 minutes of checks | $356.67, 169.84% | Match |
| ROI with a loss | -5.33 hours, -$476.67 | Match |

## 5. Price sources

`node scripts/check-ai-cost-lab-prices.mjs` read 61 official pages on 2 January 2027.

- All individual plan prices were also read by hand on that date and match.
- Six pages need a person, because an amount was not in the page text: Cohere models, Mistral 5 Flash, Mistral 5 Nano, GLM-5.4 on Mistral, MiniMax models, and Qwen on Alibaba Cloud. This does not show that those prices are wrong. They come from the AI Model Selector catalog, which was verified on 28 December 2026 and was not changed.
- Google and xAI pages redirect to new addresses. The amounts were still found.
- No public US dollar price was found for a ChatGPT Business Premium seat. Team Lab shows it as unknown and accepts your own price.

## 6. Model compatibility

59 active catalog models were run through Agent, Token and Workflow Lab. Each gives a cost or states why it cannot.

| Result | Models |
| --- | --- |
| Full result with caching | 46 |
| Full result, no caching discount published | 2: Mistral Small 4, Command R+ |
| Cost without caching, cache price not confirmed | 6: the Qwen models |
| Token counts only until you enter a price | 5: Llama 4 Scout, Llama 4 Maverick, Kimi K3.1 Pro, Command A+, Command A (since Phase 5.1) |

## 7. Checks

| Check | Result |
| --- | --- |
| Complete repository suite, `node --test tests/*.test.mjs tools/ai-selector/*.test.js` | 132 of 132 pass |
| SEO audit | 95 pages, no errors or warnings |
| axe-core, WCAG 2.2 A and AA rules and best practices | 51 states in both themes, no violations |
| Ten widths from 320 to 1920 pixels | 51 states, no page overflow, clipping or text under 13 pixels |
| Keyboard, touch, focus, dialogs, reduced motion, menu labels | Pass in Chromium |
| Firefox and WebKit | The main flow only: sample, pull, cancel, Agent Lab |
| Export, import, refused file, saving, deletion | Pass in Chromium |

The browser checks ran from scripts outside the repository, because they need Playwright and axe-core, which are not project dependencies. Automated accessibility tools find only part of the possible problems. No screen reader, physical phone or outside user was part of these checks.

Screenshots of every lab in both themes, on desktop and phone, are in `tests/screenshots/ai-cost-lab/`.

## 8. Privacy and network

- In every browser run, the page requested files only from its own address.
- The page policy contains `connect-src 'none'`. The code has no network calls, analytics or advertising, and a test checks this.
- Without opt-in, local and session storage stay empty. Turning saving off, or clearing the stack, deletes the copy.
- Inputs never enter the address. Exports are created on the device and carry a warning about personal financial information.

## 9. Price maintenance

| Command | Purpose |
| --- | --- |
| `node scripts/check-ai-cost-lab-prices.mjs --offline` | Age of each catalog, announced changes and missing prices |
| `node scripts/check-ai-cost-lab-prices.mjs` | Also reads the official pages |
| Add `--output=report.md` | Writes the report to a file |

The list of sources comes from the catalogs themselves: `plans.js`, `team-plans.js`, `cache-rules.js` and the AI Model Selector.

| Outcome | What to do |
| --- | --- |
| Listed amounts found | Nothing. This is not a verification |
| An amount was not found | Open the page. Update the value and its date only after reading it |
| Page moved or is gone | Update the link |
| Page refuses, has little text, or cannot be reached | Check by hand. The script does not try to get around it |

Provider notes: Qwen, MiniMax, Cohere and some Mistral pages need a visit by hand. OpenAI shows business prices in the local currency, so the documentation page is used. Cache rules are text and always need a person.

`.github/workflows/ai-cost-lab-price-check.yml` runs the same check. It starts only by hand, can only read the repository, uses no secrets and never edits, commits or merges. GitHub offers the button only after the file reaches the default branch. There is no schedule.

To change a price: edit the catalog, update its verification date, run the tests, and ask a person to approve the pull request.

## 10. Limitations and release blockers

Before a release:

1. Approval by the owner, then removal from `excludedPaths` and of `noindex`.
2. A decision on the LiDa header and footer. They load analytics and share links with the page address.
3. Tests with a screen reader, real phones and people outside the project.
4. A visit by hand to the six price pages above.

Known limits:

- Providers rarely publish fixed limits, so nothing predicts when a limit is reached.
- The optimizer compares published support and price, not quality or capacity. It keeps API spending as entered and adds at most two new tools.
- Each kind of work has one main tool.
- Prices are US dollars before tax. Batch, priority and regional prices are not included.
- Six tools show letters instead of logos until permission is given.

Found in other parts of the site and not changed: cached prices for GPT-5.6 above 272,000 tokens, Kimi K3.1 Pro prices and confirmed Qwen cache prices are missing in the AI Model Selector, the retirement date of Codestral 25.08 has passed, and its note about introductory rates is out of date.

## 11. Recommendations for Phase 5

1. Watch five developers use the patch bay and the optimizer without help.
2. Decide on the header and footer, then write the explanatory article with the existing analytics and AdSense setup.
3. Close the AI Model Selector gaps in a separate change.
4. Run the price check by hand for a month before considering a schedule.
5. Publish only after the blockers above are closed.

## 12. Phase 4.1: export, reports and import

Sections 7 and 8 describe Phase 4. The results below replace them for export and import.

| Format | What it does |
| --- | --- |
| PDF report | Real pages with a page preview, A4 or US Letter, optional title, up to 14 parts. The button opens the browser print window, and says so |
| CSV spreadsheet | Up to eight files: costs, scenarios and savings, workflow coverage, Pull the Plug, team, history, workflow steps, agent calls |
| JSON backup | The complete state with the schema version and the dates of the three price catalogs |
| Import | Shows what is open now beside what is in the file, lists replaced values and older catalogs, and waits for confirmation. Undo is available |

Only parts with data are offered. The former Markdown summary is replaced by the report.

How the numbers stay the same as on screen: `report-data.js` calls the functions the labs use and the report and the CSV files only format its results. Tests compare them with the engine for list prices, claimed credits, employer-paid plans, entered prices and missing prices.

| Check | Result |
| --- | --- |
| Export tests | 12, part of the repository suite |
| PDF pages in Chromium, A4 and Letter | The PDF has the same number of pages as the preview. Nothing is clipped and no heading is left alone at the end of a page, for the sample and for a stack with 15 tools, ten scenarios and 24 checkups |
| Spreadsheet safety | UTF-8 with a byte order mark, quotes, line breaks, formula characters including full-width ones, negative numbers, empty cells for unknown prices |
| Files that are refused or cleaned | Damaged JSON, another format, another version, over 1 MB, prototype keys, deep nesting, invalid values |
| Storage | An import never turns on **Remember on this device** |
| Accessibility and widths | Nine export states with axe-core in both themes, and at ten widths |
| Firefox and WebKit | Preview, page fit, backup and import |
| Network | Every request went to the page's own address |

Samples made from the sample stack are in `tests/samples/ai-cost-lab/`, and screenshots 15 to 17 are in `tests/screenshots/ai-cost-lab/`.

Limits:

- The PDF comes from the browser. The result was checked as a PDF in Chromium only. Other browsers may ignore the paper choice, so check it in the print window.
- The sample PDF was made with the same page and print styles through an automated Chromium, not by a person using the print window.
- The CSV files were not opened in Excel or Google Sheets. Their format is covered by tests.
- Long names are shortened in the charts and written in full in the tables.
- A report always uses the current price catalog. Saved checkups keep the prices of their own month.
- After an import, totals use the current catalog. The check before the import says so when the dates differ.
