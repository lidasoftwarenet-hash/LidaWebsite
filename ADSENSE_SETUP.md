# LiDa Software AdSense setup

The repository ships with advertising off. Phase 1 ownership verification stays in the homepage HTML and the root `ads.txt`. A Vercel preview or local site is never eligible for real ads.

## Architecture and placement inventory

`components/ads-config.mjs` is the only site advertising configuration. `ad-banner.mjs` owns the shared responsive display component and the single Google tag. `ads-consent.mjs` reads Google's Privacy & messaging callbacks. Vercel publishes these files using the existing static site build.

| Placement key | Exact public route | Position |
| --- | --- | --- |
| `home` | `/` | Between the site statistics and the editorial About section, outside the featured tools and contact controls |
| `engineering-article` | `/engineering` | Between the feature lifecycle and AI integration sections |
| `mcp-guide` | `/tutorials/mcp/mcp` | Between the anti-patterns and FAQ sections, well below the simulator |

The listed routes are full-document pages. Clean URLs must match the recorded canonical paths. The initial request requires a top-level visit on the production origin with no query or fragment. One approved template and one request are allowed per document. The placement is created near the viewport after consent. Unfilled, failed and timed-out units collapse. Pages do not refresh ads.

All other routes are outside the allowlist. IT Academy, Parents, verification/login pages, private and authenticated pages, API responses, the Privacy Policy, errors, catalog and tool workspaces are excluded. The aggregation landing page `/dev-news` and all HEN NEWS feeds and articles (`/hennews2409`, `/news/index` and aliases) are excluded. The feed shows attributed external stories and translations or summaries. Some articles have only a short summary. Keep it outside the allowlist unless a specific route receives editorial review for substantial first-party reporting or analysis. Do not use rewriting, summary length or the presence of a source credit as an originality check.

To expand placements, review a specific original article or guide, add its exact public route to the configuration, and place a single inert template away from controls. A tool's supporting article should be a separate public page with substantive original content. If an eligible surface ever adopts SPA routing, use full navigation when crossing into a private or interactive app. For eligible SPA integration, dispatch `lida:routechange` after History API changes wherever the Navigation API is unavailable. The current runtime tears down after a route exit and does not re-request for that document. Do not add the loader to a shared SPA root.

## Dashboard configuration before activation

1. In **Sites**, confirm Google has approved `lidasoftware.online` and accepted `ads.txt`. The apex domain uses its existing redirect to www.
2. In **Ads > By site**, confirm **Auto ads** is off for the whole site. Keep automatic formats and experiments that add ads off. Do not add any separately installed AdSense tag. The app depends on this dashboard setting so bootstrapping the CMP cannot create automatic inventory.
3. In **Privacy & messaging**, create and publish a **European regulations** message for this site. Include the [Privacy Policy](https://www.lidasoftware.online/privacy), the decline and manage options, and review Google Advertising Products (IAB vendor 755) and the vendor list. Review Google's current EEA, UK and Switzerland requirements and disclosures.
4. Create and publish a **US state regulations** message for applicable states. Choose the applicable data processing options, review vendor disclosures and confirm the opt-out link and Global Privacy Control behavior. Use the site's Google-dialog link. Leave ad-blocking recovery and forced interactions off.
5. Review the actual analytics configuration and consent obligations independently of AdSense. Confirm GA, Cloudflare, Vercel and Render settings with the account owner. Review the visitor-ID and referrer telemetry present on some private entry pages, provider retention settings and applicable regional analytics controls before activation. This PR does not change how legitimate analytics tags work.
6. In **Ads > By ad unit**, create responsive **Display ads** for the placements you approve. Copy only the assigned numeric `data-ad-slot` IDs into `slotId` in `ads-config.mjs`. Leave unapproved placements disabled or blank.

Google documents using the AdSense tag to load published Privacy & messaging messages. Once activation is authorized, that SDK download can occur before consent **solely to bootstrap the CMP**. The integration creates no ad unit and never calls `adsbygoogle.push` until Google reports both readiness signals and permission checks pass. If your privacy requirement is zero contact with Google's advertising hosts before consent, leave the feature off until a supported separate CMP bootstrap has been selected and verified.

The EU gate requires a completed TCF response. Where GDPR applies, this rollout requires the Google vendor and personalization purposes to be permitted. It also respects TCF publisher restrictions and the permitted legal bases for basic selection, measurement, audience research and product improvement. It serves no ads following a decline or uncertain signal. The US gate requires a resolved Google opt-out status and blocks opt-outs and GPC. Unknown or missing consent signals leave units unrequested. The CMP determines which messages apply; LiDa does not infer region from the browser.

Eligible pages expose **Advertising privacy choices** where EU rules apply and **Do not sell or share my personal information** where the US control applies. Both use Google's official dialogs. Opening either removes the placement and prevents new requests for that document. The current choice is reapplied on the next eligible full-page visit.

## Activate and roll back

- Keep `ADS_ENABLED = false` and `CMP_AND_DASHBOARD_READY = false` in this PR. Only after explicit approval, dashboard verification and correct slot IDs, change both flags in a separate reviewed deployment. Start with one slot. Use Google's message debugging mode with ad units disabled or all Google endpoints intercepted until consent behavior has been verified. Never click your own ads or generate test impressions with real inventory.
- If consent signals, choices, rendering or delivery are incorrect, immediately set `ADS_ENABLED = false` and deploy, or roll back to the disabled deployment in Vercel. Withdraw the site/ad units in the dashboard as needed for already-open pages. Leave verification, `ads.txt` and the privacy page available.
- Keep the policy's advertising status and vendor disclosures current when enabling ads or changing providers.

## Readiness review

- Checked repository route and application boundaries, the Vercel build and SEO metadata, shared and News footers, Vercel session handling, GA tags, custom Render analytics, Cloudflare analytics rewrites, local browser storage and examples of third-party requests. The existing contact address appears on the site and in its shared footer.
- Kept the three placements on reviewed editorial surface areas. Link directories, tool editors and aggregated stories need an individual content review before monetization. No copy was added to inflate content.
- Removed an unused Google Analytics placeholder tag from the homepage. The existing configured GA tag and custom analytics remain. Use the existing SEO audit to check internal links and redirects; external endpoints and publisher account settings can change independently.

## Official references

- [Google CMP and consent requirements](https://support.google.com/adsense/answer/13554116)
- [European regulations message](https://support.google.com/adsense/answer/10960768)
- [US state regulations message](https://support.google.com/adsense/answer/10960771)
- [Privacy & messaging API and revocation](https://developers.google.com/funding-choices/fc-api-docs)
- [AdSense TCF integration](https://support.google.com/adsense/answer/9804260)
- [Google Publisher Policies](https://support.google.com/adsense/answer/10502938)
