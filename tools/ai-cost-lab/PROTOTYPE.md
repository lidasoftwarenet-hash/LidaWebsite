# LiDa AI Cost Lab: design and review guide

The release state, checks, owner decisions, release and rollback steps are in [PHASE_5_REPORT.md](PHASE_5_REPORT.md). Calculations and price sources are in [PHASE_4_REPORT.md](PHASE_4_REPORT.md).

This branch links, indexes and publishes the tool. Production does not change until the branch is merged into `main`.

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

4. Switch to **Advanced**. Drag a slider in Agent Lab, choose **Each call** on the chart, then open Budget Optimizer, save an alternative as a scenario, and compare it in Scenario Lab.
5. Press **Export** in the header. Look through the report preview, print it as a PDF, then switch to the spreadsheet and the backup. Open the backup again to see the check before anything is replaced.

Screenshots are in `tests/screenshots/ai-cost-lab/`. Sample exports are in `tests/samples/ai-cost-lab/`.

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
| Neutral interface colors | The cables and the nine lab colors carry the meaning. Green is used only for savings and covered work |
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
5. Workflow Lab is long on phones, because each of the eight steps has four fields.
6. The words "needed" and "essential" have not been tested with people outside the project.

## Deferred

- Currencies other than US dollars, taxes and regional prices.
- Model prices by batch, priority or region.
- The shared LiDa navigation and footer. The workspace uses its own small breadcrumb and links instead, because the shared parts load analytics and external fonts.
- The explanatory article. It is the only place where ads are planned. No placement was added and all advertising flags remain off.
