import { cp, mkdir, readFile, readdir, rm, writeFile } from 'node:fs/promises';
import { dirname, relative, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { isPublicPath } from './public-files.mjs';
import { ADS_ENABLED, CMP_AND_DASHBOARD_READY, adPages, configuredPlacements } from '../components/ads-config.mjs';

const scriptDirectory = dirname(fileURLToPath(import.meta.url));
const repositoryRoot = resolve(scriptDirectory, '..');
const outputRoot = resolve(repositoryRoot, '.vercel-output');
const academyBuild = resolve(repositoryRoot, 'it-academy', 'dist');

function isPublicSource(source) {
  return isPublicPath(relative(repositoryRoot, source).split(sep).join('/'));
}

await rm(outputRoot, { recursive: true, force: true });
await mkdir(outputRoot, { recursive: true });

for (const entry of await readdir(repositoryRoot, { withFileTypes: true })) {
  const source = resolve(repositoryRoot, entry.name);
  if (!isPublicSource(source)) {
    continue;
  }

  await cp(source, resolve(outputRoot, entry.name), { recursive: true, filter: isPublicSource });
}

await cp(academyBuild, resolve(outputRoot, 'it-academy'), { recursive: true });

if (ADS_ENABLED && CMP_AND_DASHBOARD_READY) {
  for (const page of Object.values(adPages)) {
    if (!configuredPlacements(page).length) continue;
    const file = resolve(outputRoot, page.file);
    const html = await readFile(file, 'utf8');
    if (!/<\/head>/i.test(html) || !/<\/body>/i.test(html)) {
      throw new Error(`AdSense entry has no complete HTML document: ${page.file}`);
    }

    const withAds = html
      .replace(/<\/head>/i, '  <script type="module" src="/components/ad-banner.mjs"></script>\n</head>')
      .replace(/<\/body>/i, `  <div data-ad-privacy-choices hidden>
    <button type="button" data-ad-eu-choice hidden>Advertising privacy choices</button>
    <button type="button" data-ad-us-choice hidden>Do not sell or share my personal information</button>
  </div>
</body>`);
    await writeFile(file, withAds);
  }
}
