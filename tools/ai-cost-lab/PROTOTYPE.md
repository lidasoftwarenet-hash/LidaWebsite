# LiDa AI Cost Lab: prototype for review

An interactive prototype. It is not linked, not indexed and not copied to the published site.

## Start it

```sh
node scripts/ai-cost-lab-local.mjs
```

Open http://127.0.0.1:5600/tools/ai-cost-lab. Add `--port=5700` to use another port. Node is the only requirement.

## A three-minute review

1. Choose **Try a sample stack**. The board connects three plans and one API bill to five kinds of work.
2. Under **Already included in your plans**, turn on **I have claimed this credit**. The total falls from $210 to $130. Turn it off again.
3. Choose **Pull the plug** on Claude and try each simulation:

| Simulation | How to reach it | Sample result |
| --- | --- | --- |
| Reaching a limit | It reached its usage limit | $210, unchanged. Two kinds of work stop |
| Temporary loss | It is temporarily unavailable | $210, unchanged |
| Cancelling | You cancelled the subscription | $110 |
| Switching | Switch tools, then GitHub Copilot | $210. The cables move to Copilot |
| Paying for extra usage | Pay for extra usage, Most weeks, Estimate from Agent Lab | $227.56, estimated |
| Upgrading | Upgrade to Ultra | $310 |
| Waiting for the reset | Wait | $210. Work resumes after the reset |

4. Switch to **Advanced**. Change the number of calls in Agent Lab, then create a scenario in Scenario Lab.

Screenshots are in `tests/screenshots/ai-cost-lab/`.

## UX decisions

| Decision | Reason |
| --- | --- |
| A patch bay with cables, chosen over a printed statement | Both were built as studies. The statement explained the price well but not the dependency. Cables show at once what stops when a tool stops |
| The statement survives below the board | It was the clearer way to show where each price comes from. It also serves as the table view of the bar |
| The simulation replaces the heading and keeps the board in place | The result, the controls and the falling cables stay together |
| "What happened" is separate from "What you do next" | Reaching a limit and cancelling look alike but have opposite effects on the bill |
| No sample loaded at first | Nobody should mistake sample numbers for their own. The sample is one click away and is labeled |
| Solid, dashed and dotted cables | Plan, API and unconfirmed coverage do not depend on color alone. Every state also has a text label |
| Stage list first on phones during a simulation | Cables need width. On a phone the list of affected work carries the same information |
| Planned labs are plain text | They do not look like controls because they do nothing yet |
| Monograms, except for GitHub Copilot | Only its icon has an open license that we have recorded |
| "Covers the same work", never "waste" | A backup can be a good reason to pay twice |

## Where the numbers come from

- Model prices: the AI Model Selector catalog, unchanged, through its own `quote` function.
- Plans, credits and documented capabilities: `plans.js`, checked against official pages on 2 January 2027. A capability that the official page does not state is shown as not confirmed.
- Cache writes: `cache-rules.js`. Only Anthropic, Gemini 4 and four OpenAI models are verified. Other models show no price while caching is on.
- Limit frequency: "Sometimes", "Most weeks" and "Most days" stand for 5%, 20% and 40% of working days. These are our assumptions and the page says so.
- The default agent session is hypothetical.

## Privacy

The page policy blocks every network connection from scripts. There are no analytics, ads or external fonts. Nothing is stored until **Remember on this device** is on. Turning it off or clearing the stack deletes the saved copy. Inputs never enter the address.

Official links open the provider's site without a referrer.

## Checks made on 2 January 2027

- 33 calculation, state and isolation tests: `node --test tests/ai-cost-lab.test.mjs`. They include the Phase 1 reference cases R1 to R8 and R11 to R13. R9 and R10 belong to Team Lab.
- axe-core with WCAG 2.2 A and AA rules and best practices: eight screens in both themes, no violations.
- Ten widths from 320 to 1920 pixels on eight screens: no horizontal overflow, no text under 13 pixels and no button, menu or text field under 24 pixels.
- Keyboard use, focus return, announcements, touch and reduced motion in Chromium. Main flow in Firefox and WebKit.
- Network, storage and address checks.

Not done: tests with a real screen reader, physical phones, or people outside the project.

## Deferred

- Workflow Lab, ROI Lab, Team Lab and Budget Optimizer.
- Team and business plans, currencies other than US dollars, taxes, and regional prices.
- Model prices by batch, priority or region.
- Sharing and export.
- The LiDa navigation and footer. They load analytics and share links that contain the page address, so they need a decision first.
- The explanatory article. It is the only place where ads are planned. No placement was added and all advertising flags remain off.

## Known limitations

- Most providers do not publish fixed limits, so the prototype never predicts when one is reached.
- Documented support says nothing about quality or capacity.
- Each kind of work has one main tool. Splitting work between tools is not supported.
- The Agent Lab estimate assumes that blocked work looks like the session entered there.
- A newer or older plan can be entered only as "Other or older plan" with its price.
- Plan data has no update process yet. See the next section.
- Recent browsers are required for the theme colors (`light-dark()`).

## Catalog maintenance proposal

Nothing here is active, and no workflow file is included.

**Source inventory.** One entry per official page: provider, address, the facts it supports, the last verified date and how it can be read (`automatic`, `manual` or `blocked`). The addresses are already in `plans.js` and `cache-rules.js`.

**Scheduled check.** A GitHub Actions job runs weekly with read access and no secrets. It fetches each automatic source once with a timeout, extracts only the relevant section and compares it with the last reviewed copy.

| Result | Action |
| --- | --- |
| No change | Record the check. Do not change the verified date, because nobody confirmed the facts |
| Change | Open one pull request per provider with the old text, new text, link and affected fields |
| Blocked, unavailable or changed layout | Keep the current value. Open an issue after two failures in a row |
| Ambiguous, such as "up to" or a regional price | Open an issue for a person. Never guess a number |
| Not verified for 30 days | Show a notice beside the price |
| Not verified for 90 days | Treat the price as unknown |

**Approval.** A person opens the official page, confirms the value and updates the date. The job never merges. Tests check plan identifiers, source links and reference cases before a merge.

**Permissions.** Use a separate job with write access for opening pull requests, so the job that reads external pages cannot change the repository.

Before activation, check each site's terms on automated access.

## Recommendations for Phase 3

1. Watch five developers use Pull the Plug without help. Ask what the falling cables mean and what they would do next.
2. Decide whether to keep the slim header or make the LiDa navigation safe for this page.
3. Approve the source inventory and run the checker by hand before scheduling it.
4. Verify cache-write prices for the remaining models.
5. Build Team Lab next. Its reference cases R9 and R10 are ready, and team plans change the result most.
6. Write the explanatory article, then review ad placement there.
7. Remove `tools/ai-cost-lab` from `excludedPaths` and `noindex` only after approval.
