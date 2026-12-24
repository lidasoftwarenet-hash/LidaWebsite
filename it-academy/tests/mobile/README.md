# Academy touch checks

From the Academy directory, build and serve a local copy.

```sh
npm ci
npm run build
npm run preview -- --host 127.0.0.1 --port 4174 --strictPort
```

In a second terminal in the Academy directory, run these checks with Node 24.

```sh
npm install --prefix tests/mobile --no-save --package-lock=false playwright@1.66.1
tests/mobile/node_modules/.bin/playwright install --with-deps chromium webkit
node tests/mobile/run.cjs
node tests/mobile/flows.cjs
node tests/mobile/lessons.cjs
```

The scripts use disposable browser contexts. They block external HTTPS requests so third-party fonts and media are outside the test. Screenshots go to `mobile-results/`.

- The viewport check renders each route at 390 pixels, then resizes through the phone, tablet, desktop and landscape sizes. It flags unexpected horizontal scrolling and excludes intentional scrollers, decorative layers and ellipses. Inspect the screenshots for visual problems that geometry alone misses.
- The touch flows cover the drawer, lesson controls, notes, search, games, Helpdesk, profile, radio upload form, backup download and editor. They exercise local UI and do not submit edits to a server.
- The curriculum check follows Next through 80 lessons at 320 pixels with 26-pixel text and counts distinct routes and chapters.

To collect comparison screenshots, serve the unmodified production build on port 4173 and run `node tests/mobile/run.cjs before`. Expect overflow failures on that build.
