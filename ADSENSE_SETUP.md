# LiDa Software AdSense setup

Advertising is off. Phase 1 verification remains in the homepage HTML and the root `ads.txt`. The [placement inventory](ADSENSE_PLACEMENT_INVENTORY.md) records reviewed positions, excluded pages and the reasons for deferral.

## Configuration and build

`components/ads-config.mjs` holds the production origin, exact canonical routes, six responsive Display ad unit categories, page switches and placement switches. Keep `ADS_ENABLED` and `CMP_AND_DASHBOARD_READY` false until explicit activation approval. Remove a page from the allowlist or set its `enabled` to false to disable it. To disable one position set that placement's `enabled` to false. Its optional numeric `slotId` takes priority. Leave it blank to inherit a category slot. When both are blank the placement is ineligible.

The existing Vercel build publishes the shared modules and attaches the loader only to reviewed source documents with an enabled page and at least one configured position when both global switches are on. With either switch off, output HTML has no advertising loader, privacy-message bootstrap, controls or ad placeholders. Enabled documents have one loader, one SDK and one CMP instance. A placement is bound to a unique static editorial heading or section. Missing or ambiguous anchors leave that placement unrequested. Place new anchors outside forms, editors, results, downloads, page navigation and the application workspace.

The shared responsive `AdBanner` requests a position only when it is near the viewport, large enough and permitted by the CMP. It requests each position once. No-fill, request errors and timeouts remove the unit. The CSS constrains width and provides a small minimum size only during the enabled lifecycle. Live creative sizes can vary, so verify movement around the first fills and defer secondary placements if they cause material layout shifts.

Routes must match the top-level HTTPS production URL exactly, including the absence of a query or fragment. Unknown or private same-site referrer paths, referrers with query parameters or fragments, and external referrers exposing a path suppress ads. Empty referrers and external origin-only referrers are accepted. The SDK request sends an origin-only referrer using `strict-origin`. The integration does not read inputs, user storage or auth values, and passes only the configured publisher and slot IDs to AdSense. Same-origin scripts still have browser-level access to shared origin resources. Review whether sensitive apps need origin isolation before activation.

Keep ad-free applications on separate documents. A Navigation API transition, history traversal, hash change or page exit removes all units and prevents further requests in that document. For future eligible SPA integrations, dispatch `lida:routechange` after History API changes on browsers without the Navigation API. Always use full navigation from an eligible page into a private or interactive data-entry app. Do not attach the loader to a shared app shell.

## Dashboard configuration before activation

1. Confirm the site is approved in **Sites** and the `ads.txt` status is correct. Keep **Auto ads** off under **Ads > By site**, including experiments and automatic formats. No other AdSense loader should be present.
2. European and US messages are reported published. Confirm both messages are attached to this domain under **Privacy & messaging**, and verify EU acceptance, decline and revocation and US opt-out and Global Privacy Control. Use the Privacy Policy URL, the proper vendor disclosure and Google Advertising Products (IAB vendor 755). Keep ad-block recovery and forced interactions off.
3. In **Ads > By ad unit**, create responsive **Display** units for the intended groups. For the initial test, leave category IDs blank and fill one reviewed placement override. Copy only real dashboard-assigned IDs into `categorySlotIds` or the position overrides. A reused category unit reports collectively. Use a position override when separate reporting is needed.
4. Verify the real CMP in Google's message debug mode with no live inventory requests. Review existing Google Analytics, Cloudflare and visitor-ID/referrer telemetry, including regional privacy controls and retention. This change preserves the site's current consent policy and analytics behavior. No limited-ad or non-personalized fallback is added.
5. Update the public privacy policy's activation status at launch. Confirm that the public policy stays accessible to Google's review.

Google's documented tag can load the CMP messages after the flags and required configuration are ready. That tag can contact a Google advertising host **to bootstrap consent**, before any manual unit is created. All manual requests wait for Google to report both consent signals and permissions. The EU check requires completed TCF consent and publisher restrictions, and the US check blocks opt-outs and GPC. Unknown and pending results fail closed. If the launch requirement is zero contact with Google's advertising hosts before consent, leave the flags off until a supported separate CMP bootstrap is chosen and verified.

Where applicable, **Advertising privacy choices** and **Do not sell or share my personal information** open Google's corresponding dialogs. Opening either removes all page units and stops requests in that document. The choice is reapplied on the next eligible full-page visit.

## Activation and rollback

Change the two flags only in a separately approved deployment after verifying the account settings, real IDs, consent behavior and placement checks. No traffic, campaign or device should be used to click or repeatedly load your own live ads. Reconfirm clean production URLs and sample each newly enabled category at desktop and mobile sizes.

If privacy, consent or layouts fail, set `ADS_ENABLED = false` and deploy or roll back to the last disabled deployment. The build then removes the bootstrap from output. Shut down the affected units in AdSense if already-open pages also need intervention. Preserve `ads.txt`, verification and the Privacy Policy.

Use Google's [Publisher Policies](https://support.google.com/adsense/answer/10502938), [placement policies](https://support.google.com/adsense/answer/1346295), [CMP requirements](https://support.google.com/adsense/answer/13554116), [Privacy & messaging API](https://developers.google.com/funding-choices/fc-api-docs), [TCF publisher integration](https://support.google.com/adsense/answer/9804260) and [US state message setup](https://support.google.com/adsense/answer/10960771) as launch references.
