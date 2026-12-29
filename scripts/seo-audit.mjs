// Usage: npm run seo:audit            checks the repository without network access
//        npm run seo:audit:live      also checks HTTP responses from production
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { isPublicPath } from './public-files.mjs';

const repositoryRoot = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const origin = 'https://www.lidasoftware.online';
const organizationId = `${origin}/#organization`;
const requestTimeoutMilliseconds = 20_000;
const requestConcurrency = 10;
const descriptionLengthRange = { minimum: 50, maximum: 170 };
const maximumTitleLength = 80;

const protectedPaths = ['/parents', '/it-academy'];
// Reachable pages that are deliberately absent from the sitemap and llms.txt.
const unlistedPaths = [
  ...protectedPaths,
  '/verify',
  '/news',
  '/hennews2409',
  '/interview-prep-site',
  '/HenPortfolio',
  '/tools/promptPilot/landing',
];
const searchCrawlers = ['Googlebot', 'Bingbot', 'OAI-SearchBot', 'ChatGPT-User', 'Claude-SearchBot', 'Claude-User', 'PerplexityBot'];
const trainingCrawlers = ['GPTBot', 'ClaudeBot', 'Google-Extended', 'Applebot-Extended', 'CCBot', 'meta-externalagent'];

const errors = [];
const warnings = [];
const reportError = (location, message) => errors.push(`${location}: ${message}`);
const reportWarning = (location, message) => warnings.push(`${location}: ${message}`);

const readText = (relativePath) => readFileSync(resolve(repositoryRoot, relativePath), 'utf8');
const isUnder = (path, parent) => path === parent || path.startsWith(`${parent}/`);
const isUnlisted = (path) => unlistedPaths.some((parent) => isUnder(path, parent));

function listPublicFiles(directory = '') {
  return readdirSync(resolve(repositoryRoot, directory), { withFileTypes: true }).flatMap((entry) => {
    const relativePath = directory ? `${directory}/${entry.name}` : entry.name;
    if (!isPublicPath(relativePath)) return [];
    return entry.isDirectory() ? listPublicFiles(relativePath) : [relativePath];
  });
}

function toRoute(file) {
  return `/${file.replace(/(^|\/)index\.html$/, '').replace(/\.html$/, '')}`;
}

function decodeEntities(text) {
  return text.replace(/&quot;/g, '"').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');
}

function readAttribute(tag, name) {
  const match = tag.match(new RegExp(`\\s${name}=(?:"([^"]*)"|'([^']*)')`, 'i'));
  return match ? decodeEntities(match[1] ?? match[2]) : null;
}

function parsePage(file) {
  const html = readText(file);
  const markup = html
    .replace(/<!--[\s\S]*?-->/g, '')
    .replace(/(<script\b[^>]*>)[\s\S]*?<\/script>/gi, '$1</script>')
    .replace(/<style\b[\s\S]*?<\/style>/gi, '');
  const tags = markup.match(/<(?:"[^"]*"|'[^']*'|[^'">])+>/g) ?? [];
  const findMeta = (name) => tags
    .filter((tag) => /^<meta\s/i.test(tag) && [readAttribute(tag, 'name'), readAttribute(tag, 'property')].includes(name))
    .map((tag) => readAttribute(tag, 'content'));
  return {
    file,
    route: toRoute(file),
    titles: [...markup.matchAll(/<title>([\s\S]*?)<\/title>/gi)].map((match) => decodeEntities(match[1].trim())),
    descriptions: findMeta('description'),
    robots: findMeta('robots').join(',').toLowerCase(),
    openGraphUrls: findMeta('og:url'),
    images: [...findMeta('og:image'), ...findMeta('twitter:image')],
    canonicals: tags
      .filter((tag) => /^<link\s/i.test(tag) && readAttribute(tag, 'rel') === 'canonical')
      .map((tag) => readAttribute(tag, 'href')),
    headingCount: tags.filter((tag) => /^<h1[\s>]/i.test(tag) || readAttribute(tag, 'aria-level') === '1').length,
    imagesWithoutAlt: tags.filter((tag) => /^<img\s/i.test(tag) && readAttribute(tag, 'alt') === null).length,
    references: tags
      .filter((tag) => /^<(?:a|link|script|img|source|iframe|video|audio)\s/i.test(tag))
      .map((tag) => ({ isLink: /^<a\s/i.test(tag), url: readAttribute(tag, 'href') ?? readAttribute(tag, 'src') }))
      .filter((reference) => reference.url && !reference.url.includes('${')),
    structuredData: [...html.matchAll(/<script[^>]*application\/ld\+json[^>]*>([\s\S]*?)<\/script>/gi)].map((match) => match[1]),
  };
}

const configuration = JSON.parse(readText('vercel.json'));
const publicFiles = new Set(listPublicFiles());
const pages = [...publicFiles].filter((file) => file.endsWith('.html')).map(parsePage);
const pagesByRoute = new Map(pages.map((page) => [page.route, page]));
const redirectSources = new Map(configuration.redirects.map((redirect) => [redirect.source, redirect.destination]));
const rewriteSources = configuration.rewrites.map((rewrite) => rewrite.source);

function parseInternalUrl(value, baseRoute = '/') {
  if (/^(?:#|data:|mailto:|tel:|javascript:|blob:)/i.test(value)) return null;
  let url;
  try {
    url = new URL(value, origin + baseRoute);
  } catch {
    return { path: value, isInvalid: true };
  }
  if (!/^(?:www\.)?lidasoftware\.online$/.test(url.hostname)) return null;
  return { path: decodeURIComponent(url.pathname), isInvalid: false };
}

// Returns null when the path is served directly, otherwise the reason it is not.
function describeProblem(path) {
  if (redirectSources.has(path)) return `redirects to ${redirectSources.get(path)}`;
  if (path === '/' || pagesByRoute.has(path) || pagesByRoute.has(path.replace(/\/$/, ''))) return null;
  if (path.endsWith('.html') && publicFiles.has(path.slice(1))) return `redirects to ${toRoute(path.slice(1))}`;
  if (publicFiles.has(path.slice(1))) return null;
  if (path.startsWith('/_vercel/') || protectedPaths.some((parent) => isUnder(path, parent))) return null;
  if (rewriteSources.includes(path)) return null;
  return 'does not exist';
}

function checkSitemap() {
  const xml = readText('sitemap.xml');
  if (!/^<\?xml version="1\.0" encoding="UTF-8"\?>/.test(xml)) reportError('sitemap.xml', 'missing XML declaration');
  if (!xml.includes('<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">')) reportError('sitemap.xml', 'wrong XML namespace');
  const openTags = (xml.match(/<(?:urlset|url|loc|lastmod)[\s>]/g) ?? []).length;
  const closeTags = (xml.match(/<\/(?:urlset|url|loc|lastmod)>/g) ?? []).length;
  if (openTags !== closeTags) reportError('sitemap.xml', 'unbalanced tags');

  const routes = new Set();
  const today = new Date().toISOString().slice(0, 10);
  for (const [, entry] of xml.matchAll(/<url>([\s\S]*?)<\/url>/g)) {
    const location = entry.match(/<loc>([^<]+)<\/loc>/)?.[1] ?? '';
    const lastModified = entry.match(/<lastmod>([^<]+)<\/lastmod>/)?.[1] ?? '';
    if (!location.startsWith(`${origin}/`)) {
      reportError('sitemap.xml', `invalid location "${location}"`);
      continue;
    }
    const route = location.slice(origin.length);
    if (routes.has(route)) reportError('sitemap.xml', `duplicate URL ${location}`);
    routes.add(route);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(lastModified) || Number.isNaN(Date.parse(lastModified))) {
      reportError('sitemap.xml', `invalid lastmod for ${location}`);
    } else if (lastModified > today) {
      reportWarning('sitemap.xml', `lastmod is in the future for ${location}`);
    }
    if (isUnlisted(route)) reportError('sitemap.xml', `contains private or unlisted page ${location}`);
    const problem = describeProblem(route);
    if (problem) reportError('sitemap.xml', `${location} ${problem}`);
    else if (!pagesByRoute.has(route)) reportError('sitemap.xml', `${location} is not the canonical form of a page`);
  }
  for (const page of pages) {
    if (!routes.has(page.route) && !isUnlisted(page.route)) reportError(page.file, 'public page is missing from sitemap.xml');
  }
  return routes;
}

function checkMetadata(page) {
  const expectedUrl = origin + page.route;
  if (page.titles.length !== 1 || !page.titles[0]) reportError(page.file, `expected one title, found ${page.titles.length}`);
  else if (page.titles[0].length > maximumTitleLength) reportWarning(page.file, `title has ${page.titles[0].length} characters`);
  if (page.descriptions.length !== 1 || !page.descriptions[0]) {
    reportError(page.file, `expected one meta description, found ${page.descriptions.length}`);
  } else if (page.descriptions[0].length < descriptionLengthRange.minimum || page.descriptions[0].length > descriptionLengthRange.maximum) {
    reportWarning(page.file, `description has ${page.descriptions[0].length} characters`);
  }
  if (page.canonicals.length !== 1 || page.canonicals[0] !== expectedUrl) {
    reportError(page.file, `canonical is "${page.canonicals.join(', ')}", expected ${expectedUrl}`);
  }
  if (page.openGraphUrls.length !== 1 || page.openGraphUrls[0] !== expectedUrl) reportError(page.file, 'og:url does not match the canonical URL');
  if (page.robots.includes('noindex')) reportError(page.file, 'is in the sitemap but has a noindex directive');
  if (page.headingCount !== 1) reportWarning(page.file, `expected one level-1 heading, found ${page.headingCount}`);
  if (page.imagesWithoutAlt) reportWarning(page.file, `${page.imagesWithoutAlt} image(s) without alt text`);
  for (const image of page.images) {
    const reference = parseInternalUrl(image);
    if (reference && !publicFiles.has(reference.path.slice(1))) reportError(page.file, `social image does not exist: ${image}`);
  }
}

function checkDuplicates(listedPages, property) {
  const filesByValue = new Map();
  for (const page of listedPages) {
    const value = page[property][0];
    if (value) filesByValue.set(value, [...(filesByValue.get(value) ?? []), page.file]);
  }
  for (const [value, files] of filesByValue) {
    if (files.length > 1) reportError(files.join(', '), `duplicate ${property}: "${value}"`);
  }
}

function checkStructuredDataNode(page, node) {
  if (Array.isArray(node)) {
    node.forEach((item) => checkStructuredDataNode(page, item));
    return;
  }
  if (!node || typeof node !== 'object') return;
  if (node.aggregateRating || node.review) reportError(page.file, 'JSON-LD contains a rating or review');
  if (node['@type'] === 'Organization' && node['@id'] !== organizationId) {
    reportError(page.file, `Organization in JSON-LD must use @id ${organizationId}`);
  }
  for (const [key, value] of Object.entries(node)) {
    if (typeof value !== 'string') {
      checkStructuredDataNode(page, value);
    } else if (/^https?:/.test(value) && key !== '@context') {
      const reference = parseInternalUrl(value);
      const problem = reference && describeProblem(reference.path);
      if (problem) reportError(page.file, `JSON-LD ${key} ${value} ${problem}`);
    }
  }
}

function checkStructuredData(page, isListed) {
  if (isListed && page.structuredData.length !== 1) reportError(page.file, `expected one JSON-LD block, found ${page.structuredData.length}`);
  for (const source of page.structuredData) {
    let data;
    try {
      data = JSON.parse(source);
    } catch (error) {
      reportError(page.file, `invalid JSON-LD: ${error.message}`);
      continue;
    }
    if (data['@context'] !== 'https://schema.org') reportError(page.file, 'JSON-LD has an unexpected @context');
    checkStructuredDataNode(page, data);
  }
}

function checkReferences(page, isListed, linkedRoutes) {
  for (const { url, isLink } of page.references) {
    const reference = parseInternalUrl(url, page.route);
    if (!reference) continue;
    const problem = reference.isInvalid ? 'is not a valid URL' : describeProblem(reference.path);
    if (problem?.startsWith('redirects')) {
      if (isListed) reportError(page.file, `link ${url} ${problem}`);
    } else if (problem) reportError(page.file, `${isLink ? 'link' : 'asset'} ${url} ${problem}`);
    else if (isLink && isListed && reference.path !== page.route) linkedRoutes.add(reference.path);
  }
}

function checkRedirects() {
  for (const { source, destination } of configuration.redirects) {
    const target = destination.replace(/\/:path[+*]$/, '');
    const problem = describeProblem(target);
    if (problem) reportError('vercel.json', `redirect ${source} -> ${destination}: target ${problem}`);
    if (source === destination) reportError('vercel.json', `redirect loop at ${source}`);
  }
}

function checkRobots() {
  const text = readText('robots.txt');
  const groups = new Map();
  let agents = [];
  let isReadingAgents = false;
  for (const line of text.split(/\r?\n/)) {
    const [, field, value] = line.replace(/#.*/, '').match(/^\s*([A-Za-z-]+)\s*:\s*(.*?)\s*$/) ?? [];
    if (!field) continue;
    if (/^user-agent$/i.test(field)) {
      if (!isReadingAgents) agents = [];
      agents.push(value.toLowerCase());
      if (groups.has(value.toLowerCase())) reportError('robots.txt', `conflicting groups for ${value}`);
      groups.set(value.toLowerCase(), []);
      isReadingAgents = true;
    } else {
      isReadingAgents = false;
      if (/^(?:dis)?allow$/i.test(field)) agents.forEach((agent) => groups.get(agent).push(`${field.toLowerCase()}:${value}`));
    }
  }
  const isBlocked = (agent) => (groups.get(agent.toLowerCase()) ?? groups.get('*') ?? []).includes('disallow:/');
  if (!groups.has('*')) reportError('robots.txt', 'has no default group');
  if (!text.includes(`Sitemap: ${origin}/sitemap.xml`)) reportError('robots.txt', 'has no sitemap reference');
  for (const crawler of searchCrawlers) if (isBlocked(crawler)) reportError('robots.txt', `blocks search crawler ${crawler}`);
  for (const crawler of trainingCrawlers) if (!isBlocked(crawler)) reportError('robots.txt', `does not block training crawler ${crawler}`);
  for (const path of protectedPaths) {
    if (text.includes(path)) reportError('robots.txt', `mentions ${path}, which would hide its noindex directive from crawlers`);
  }
}

function checkProtectedPages() {
  for (const source of ['/parents', '/parents.html', '/it-academy', '/it-academy/', '/it-academy/:path*']) {
    const header = configuration.headers.find((entry) => entry.source === source)?.headers.find(({ key }) => key === 'X-Robots-Tag');
    if (!header?.value.includes('noindex')) reportError('vercel.json', `${source} has no noindex header`);
  }
  for (const route of ['/parents', '/verify']) {
    if (!pagesByRoute.get(route)?.robots.includes('noindex')) reportError(route, 'has no noindex meta directive');
  }
  if (!configuration.proxy?.matcher.includes('/it-academy/:path*')) reportError('vercel.json', 'the IT Academy proxy matcher is missing');
}

function checkLanguageModelIndex(sitemapRoutes) {
  const text = readText('llms.txt');
  const urls = [...text.matchAll(/\]\((https?:[^)]+)\)/g)].map((match) => match[1]);
  if (!text.startsWith('# ')) reportError('llms.txt', 'must start with a level-1 heading');
  for (const url of urls) {
    if (!url.startsWith(`${origin}/`)) reportWarning('llms.txt', `external URL ${url}`);
    else if (!sitemapRoutes.has(url.slice(origin.length))) reportError('llms.txt', `${url} is not a canonical sitemap URL`);
  }
  const listed = new Set(urls);
  for (const route of sitemapRoutes) {
    if (route !== '/' && !listed.has(origin + route)) reportWarning('llms.txt', `does not list ${route}`);
  }
}

function checkBuildOutput() {
  const outputRoot = resolve(repositoryRoot, '.vercel-output');
  if (!existsSync(outputRoot)) return;
  for (const file of readdirSync(outputRoot, { recursive: true })) {
    const relativePath = file.replaceAll('\\', '/');
    if (!isUnder(relativePath, 'it-academy') && !isPublicPath(relativePath)) reportError('.vercel-output', `contains ${relativePath}`);
  }
}

async function runConcurrently(items, task) {
  const queue = [...items];
  await Promise.all(Array.from({ length: requestConcurrency }, async () => {
    while (queue.length) await task(queue.shift());
  }));
}

async function request(url) {
  return fetch(url, { redirect: 'manual', signal: AbortSignal.timeout(requestTimeoutMilliseconds) });
}

async function checkProduction(sitemapRoutes) {
  const check = (path, verify) => ({ path, verify });
  const checks = [
    ...[...sitemapRoutes].map((route) => check(route, async (response) => {
      if (response.status !== 200) return `returned ${response.status}`;
      if (/noindex/i.test(response.headers.get('x-robots-tag') ?? '')) return 'has a noindex header';
      return (await response.text()).includes(`<link rel="canonical" href="${origin}${route}">`) ? null : 'serves a different canonical URL';
    })),
    ...configuration.redirects.filter(({ source }) => !source.includes(':')).map(({ source, destination }) => check(source, (response) => {
      const target = new URL(response.headers.get('location') ?? '', origin).pathname;
      return response.status === 308 && target === destination ? null : `returned ${response.status} to ${target}, expected 308 to ${destination}`;
    })),
    check('/parents', (response) => (/noindex/.test(response.headers.get('x-robots-tag') ?? '') ? null : 'has no noindex header')),
    ...['/it-academy', '/it-academy/index.html'].map((path) => check(path, (response) => (
      [307, 308].includes(response.status) ? null : `is not protected (returned ${response.status})`))),
    ...['/package.json', '/proxy.js', '/server/parents-auth.js', '/test_script.js', '/migrate.js', '/tools/ai-selector/REPORT.md', '/nav-preview'].map((path) => (
      check(path, (response) => (response.status === 404 ? null : `development file is public (returned ${response.status})`)))),
    ...['/robots.txt', '/sitemap.xml', '/llms.txt'].map((path) => check(path, async (response) => {
      const normalize = (text) => text.replace(/\r\n/g, '\n').trim();
      return response.status === 200 && normalize(await response.text()) === normalize(readText(path.slice(1))) ? null : 'differs from the repository';
    })),
  ];
  await runConcurrently(checks, async ({ path, verify }) => {
    try {
      const problem = await verify(await request(origin + path));
      if (problem) reportError(`live ${path}`, problem);
    } catch (error) {
      reportWarning(`live ${path}`, `could not be checked (${error.message})`);
    }
  });

  const organization = JSON.parse(pagesByRoute.get('/').structuredData[0])['@graph'].find((node) => node['@id'] === organizationId);
  await runConcurrently([...organization.sameAs, ...organization.founder.sameAs], async (url) => {
    try {
      const response = await request(url);
      if (response.status !== 200) reportWarning(url, `returned ${response.status}; check this external profile in a browser`);
    } catch (error) {
      reportWarning(url, `could not be checked (${error.message})`);
    }
  });
  return checks.length;
}

const sitemapRoutes = checkSitemap();
const listedPages = pages.filter((page) => sitemapRoutes.has(page.route));
const linkedRoutes = new Set();

listedPages.forEach(checkMetadata);
checkDuplicates(listedPages, 'titles');
checkDuplicates(listedPages, 'descriptions');
for (const page of pages) {
  const isListed = sitemapRoutes.has(page.route);
  checkStructuredData(page, isListed);
  checkReferences(page, isListed, linkedRoutes);
}
for (const file of ['components/site-nav-v2.js', 'components/site-footer-v2.js']) {
  const references = [...readText(file).matchAll(/<a\s[^>]*href="([^"$]+)"/g)].map((match) => ({ url: match[1], isLink: true }));
  checkReferences({ file, route: '/', references }, true, linkedRoutes);
}
for (const route of sitemapRoutes) {
  if (route !== '/' && !linkedRoutes.has(route)) reportError(route, 'is an orphan page with no internal links');
}
checkRedirects();
checkRobots();
checkProtectedPages();
checkLanguageModelIndex(sitemapRoutes);
checkBuildOutput();
const liveCheckCount = process.argv.includes('--live') ? await checkProduction(sitemapRoutes) : 0;

warnings.forEach((message) => console.warn(`WARNING  ${message}`));
errors.forEach((message) => console.error(`ERROR    ${message}`));
console.log(`\nChecked ${pages.length} public pages, ${sitemapRoutes.size} sitemap URLs${liveCheckCount ? ` and ${liveCheckCount} live URLs` : ''}.`);
console.log(`${errors.length} error(s), ${warnings.length} warning(s).`);
if (!liveCheckCount) console.log('Production responses and external profiles were not checked. Use npm run seo:audit:live.');
process.exitCode = errors.length ? 1 : 0;
