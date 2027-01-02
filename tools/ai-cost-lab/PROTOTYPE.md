# LiDa AI Cost Lab: prototype for review

An interactive prototype. It is not linked, not indexed and not copied to the published site.

## Start it

```sh
node scripts/ai-cost-lab-local.mjs
```

Open http://127.0.0.1:5600/tools/ai-cost-lab. Add `--port=5700` to use another port. Node is the only requirement.

## A three-minute review

1. Untick any work you do not need, and point at a tool to preview its cables. Then choose **Plug in a sample**. The patch bay connects three plans and one API bill to five kinds of work.
2. Under **Money already in your plans**, turn on **I have claimed this credit**. The total falls from $210 to $130. Turn it off again.
3. Drag the Claude plug out, or press **Pull**, and try each simulation:

| Simulation | How to reach it | Sample result |
| --- | --- | --- |
| Reaching a limit | Hit its limit | $210, unchanged. Two kinds of work stop |
| Temporary loss | Went offline | $210, unchanged |
| Cancelling | I cancelled it | $110 |
| Switching | Switch tools, then GitHub Copilot | $210. The cables move to Copilot |
| Paying for extra usage | Pay for extra, Most weeks, Estimate from Agent Lab | $227.56, estimated |
| Upgrading | Upgrade to Ultra | $310 |
| Waiting for the reset | Wait | $210. Work resumes after the reset |

4. Switch to **Advanced**. Drag a slider in Agent Lab, choose **Each call** on the chart, then start a scenario from a template in Scenario Lab.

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
| A compact patch bay on phones, with plan settings below it | The cables are the idea of the product, so phones keep them |
| Planned labs are not shown | They do nothing yet, so they only distracted |
| Neutral interface colors | The cables and the four lab colors carry the meaning. Green is used only for savings and covered work |
| One surface for the board, with a faint dot grid only where cables run | The earlier black panel looked like an empty or disabled screen. The connection area now follows the theme |
| Dark theme for every new visitor | Light and System stay one click away. A choice lasts for the visit, and across visits only with **Remember on this device** |
| People say which work they need | Work they do not do is left out of the coverage figure and is never called missing |
| A missing price shows as Unknown, or as a minimum such as $190+ | A plain $0 would look free. Free plans say Free in the statement |
| Warnings appear only where something stopped | A dashed outline on the unplugged tool and a light tint on stopped work, instead of red frames around the board |
| Notices close after 6 seconds, or 12 with Undo | They wait while someone points at them, and disappear when the mode changes |
| Cable thickness follows cost | The most expensive tool is visible before reading a number |
| A slider beside every main number | Sliders invite exploration. The number field still accepts exact values, including values beyond the slider |
| Official artwork for GitHub Copilot, Google Antigravity and Zed only | See Provider logos |
| "Covers the same work", never "waste" | A backup can be a good reason to pay twice |

## Where the numbers come from

- Model prices: the AI Model Selector catalog, unchanged, through its own `quote` function.
- Plans, credits and documented capabilities: `plans.js`, checked against official pages on 2 January 2027. A capability that the official page does not state is shown as not confirmed.
- Cache prices: the catalog for cached input, `cache-rules.js` for everything else. See the next section.
- Limit frequency: "Sometimes", "Most weeks" and "Most days" stand for 5%, 20% and 40% of working days. These are our assumptions and the page says so.
- The default agent session is hypothetical.

## When a price is missing

The labs calculate everything the known prices allow. Only the results that need the missing price say "Unknown".

| Situation | What the page shows |
|---|---|
| Caching exists, but a cache price is not confirmed | Cost, month, year and chart without caching. The caching saving is unknown. Buttons to calculate without caching or to enter the price |
| No caching discount is published | Full results. The caching switch is off and locked, with the reason. The choice returns with the next model that has caching |
| No list price at all | Token counts and a button to enter prices. Never $0 |
| The session outgrows the model | Results up to the last call that fits |
| More cached tokens than input tokens | Results without caching |

Entered prices belong to one model, are labelled as yours, and never change the AI Model Selector catalog. An empty field means the list price, and an entered 0 means free. Cache writes follow an entered input price unless a write price is entered too.

Cache rules per provider, read on the official pages on 2 January 2027:

| Provider | New tokens written to the cache | Status |
|---|---|---|
| Anthropic | 1.25 times the input price, 5 minutes | Documented |
| OpenAI, GPT-5.6 and later | 1.25 times the input price, 30 minutes | Documented |
| Google Gemini 4 | Input price, then 1.25 times from 12 January 2027 | Documented |
| Google Gemini 3, implicit caching | Input price, no storage fee | Documented |
| DeepSeek, xAI, MiniMax, Mistral, GLM on Mistral, gpt-oss on Groq | Input price, no extra fee listed | Documented |
| Kimi K3 | Billed separately, at the same price as input for 5 minutes | Documented |
| Qwen on Alibaba Cloud | Caching supported. The page gives example rates, not a price for each model | Not confirmed |
| Mistral Small 4, Cohere | No cached price is published | No caching discount |
| Llama, self-hosted | Depends on the host | Not confirmed |

Longer cache lifetimes and Gemini explicit caching, which has a storage fee, are not calculated.

## Privacy

The page policy blocks every network connection from scripts. There are no analytics, ads or external fonts. Nothing is stored until **Remember on this device** is on. Turning it off or clearing the stack deletes the saved copy. Inputs never enter the address.

Official links open the provider's site without a referrer.

## Checks made on 2 January 2027

- 54 calculation, state and isolation tests: `node --test tests/ai-cost-lab.test.mjs`. They include the Phase 1 reference cases R1 to R8 and R11 to R13. R9 and R10 belong to Team Lab. Three of them run every active catalog model through the caching and missing-price cases.
- axe-core with WCAG 2.2 A and AA rules and best practices: seventeen screens in both themes, no violations.
- Ten widths from 320 to 1920 pixels on seventeen screens, including one tool, no needed work, only free or unpriced tools, eleven sources and very large amounts: no horizontal overflow, no text under 13 pixels and no button, menu or text field under 24 pixels.
- Keyboard use, sliders, the model dialog, dragging a plug, focus return, announcements, touch and reduced motion in Chromium. Main flow in Firefox and WebKit.
- Dark by default on a light device, theme choice, unknown totals, needed work, notices that expire, highlighting by touch, cables staying off the cards, menu labels that fit from 320 to 1440 pixels, and a board that stays in place between simulations.
- Missing prices, models without caching, entered prices, sessions that are too long and model switching: fourteen more screens, with the same axe, width and behaviour checks.
- Network, storage and address checks.

Not done: tests with a real screen reader, physical phones, or people outside the project.

## Provider logos

Checked on the providers' own pages on 2 January 2027. This is our reading, not legal advice.

| Provider | Finding | Shown |
| --- | --- | --- |
| GitHub Copilot | The brand rules require permission. The icon comes from Octicons, which has an MIT license | Icon |
| Google Antigravity | Approved artwork only, with no implied partnership | Official symbol |
| Zed | Allowed with conditions, including blue, white or black only | Official symbol |
| Anthropic, OpenAI, AWS Kiro | Written permission required | Monogram |
| xAI, Devin, Replit | No logo rules found | Monogram |

Artwork is stored in `marks.js`, so a logo can replace a monogram after permission is given.

## Compared with the first prototype

| Before | Now |
| --- | --- |
| A three-line headline pushed the board down and the middle of the board was empty | One-line headline, live figures and the whole board fit in 1440 by 900 |
| The total was a line of text and appeared only after adding a tool | Month, year, savings and covered work are always visible and update in place |
| Green everywhere | Neutral surfaces, with color reserved for tools, labs and states |
| Thin flat lines | Cables with weight, plugs and a short pulse when connected. They fall when pulled |
| A Pull the plug link on each card | A socket on every tool that can be dragged or pressed |
| Outlined letters | Solid tool tiles, with official artwork where permitted |
| Text list of labs beside planned modules | Sidebar with an icon, a purpose and a color for each working lab |
| Number fields only | Sliders, number fields and example workloads together |
| Model menu with cut-off names | Searchable dialog with full names and prices |
| Session and monthly cost apart | Session, month and year side by side |

## Changed in the final polish

| Before | Now |
| --- | --- |
| Theme followed the device | Dark navy for new visitors, with Light and System |
| A black perforated panel, also in the light theme | A board on the page surface with a faint dot grid behind the cables |
| Tall, mostly empty board with one or two tools | Work rows take one line, and the tools to add move under your own |
| Cables ended inside cards and crossed controls | Cables run only between connection points on the card edges. Previews pass behind other tools |
| Unknown prices counted as $0 | Unknown, or a minimum with a link that opens the missing price |
| Unused work counted as missing | Left out once it is marked as not needed |
| A star with no explanation | A sentence below the list, and the word Essential during a simulation |
| Highlighting by pointer only | Select a tool name, by touch, mouse or keyboard |
| Notices stayed until closed | Small, in the corner, and temporary |
| $0.8782 a session | $0.88, with exact rates in the tables |

## Remaining UX weaknesses

1. Six of nine tools still show monograms, so recognition is weaker than with logos.
2. On phones with many tools the page is long, and cables from the lower tools run a long way up.
3. Claude and the Anthropic API share a color. Only the dashed line and the icon separate them.
4. With eight or more tools, the list of work ends well above the list of tools.
5. Between 941 and 1240 pixels the short hint above the cables is hidden to save space.
6. The words "needed" and "essential" have not been tested with people outside the project.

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
4. Add the gaps found in the AI Model Selector catalog: Kimi K3.1 Pro prices, cached prices for GPT-5.6 above 272,000 tokens, and Qwen cache prices once they are confirmed.
5. Build Team Lab next. Its reference cases R9 and R10 are ready, and team plans change the result most.
6. Write the explanatory article, then review ad placement there.
7. Remove `tools/ai-cost-lab` from `excludedPaths` and `noindex` only after approval.
