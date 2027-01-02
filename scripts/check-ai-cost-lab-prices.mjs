// Usage: node scripts/check-ai-cost-lab-prices.mjs --offline      checks the age and completeness of the catalog
//        node scripts/check-ai-cost-lab-prices.mjs                also reads the official pages
//        node scripts/check-ai-cost-lab-prices.mjs --output=report.md
// The script only writes a report. It never changes a catalog.
import { writeFile } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';
import { verified as MODEL_PRICES_VERIFIED } from '../tools/ai-selector/data.js';
import { CACHE_RULES_VERIFIED, findAnnouncedChanges, findCachePolicy } from '../tools/ai-cost-lab/cache-rules.js';
import { availableModels } from '../tools/ai-cost-lab/cost-engine.js';
import { CATALOG_VERIFIED, findPriceAge, isOtherPlan, PRODUCTS } from '../tools/ai-cost-lab/plans.js';
import { TEAM_PLANS } from '../tools/ai-cost-lab/team-plans.js';

const TIMEOUT_MILLISECONDS = 20_000;
const PARALLEL_REQUESTS = 6;
const MINIMUM_PAGE_LENGTH = 500;
const GENERIC_CLIENT = 'price-source-check/1.0';
const REFUSED_STATUSES = new Set([401, 403, 407, 429, 451]);
const MISSING_STATUSES = new Set([404, 410]);

export const RESULTS = {
  found: 'Listed amounts found',
  review: 'Needs a person: an amount was not found',
  reachable: 'Page opens, rules need a person',
  moved: 'Page address changed',
  missing: 'Page is gone',
  refused: 'Page refuses automated requests, check by hand',
  unreadable: 'Page has too little readable text, check by hand',
  failed: 'Page could not be reached',
};

export function createInventory(date) {
  const entries = [
    ...PRODUCTS.flatMap(({ name, sourceUrl, plans }) => plans.filter(({ monthlyPrice }) => monthlyPrice > 0)
      .map((plan) => ({ url: sourceUrl, entry: `${name} ${plan.name}`, amounts: [plan.monthlyPrice], verified: CATALOG_VERIFIED }))),
    ...PRODUCTS.flatMap(({ name, plans }) => plans.filter(({ includedApiCredit }) => includedApiCredit)
      .map(({ name: planName, includedApiCredit }) => ({ url: includedApiCredit.termsUrl, entry: `${name} ${planName} API credit`, amounts: [includedApiCredit.amount], verified: CATALOG_VERIFIED }))),
    ...TEAM_PLANS.map(({ name, sourceUrl, seats, flatPrice, verified }) => ({
      url: sourceUrl, entry: name, verified,
      amounts: [flatPrice, ...seats.flatMap(({ monthlyPrice, annualPrice }) => [monthlyPrice, annualPrice])].filter((amount) => amount !== null),
    })),
    ...availableModels.filter(({ sources }) => sources?.length > 0).map(({ name, sources, input, output }) => ({
      url: sources[0], entry: name, amounts: [input, output].filter((amount) => amount !== null), verified: MODEL_PRICES_VERIFIED,
    })),
    ...availableModels.map((model) => ({ url: findCachePolicy(model, date).sourceUrl, entry: `${model.name} cache rules`, amounts: [], verified: CACHE_RULES_VERIFIED })).filter(({ url }) => url),
  ];
  const pages = new Map();
  for (const { url, ...entry } of entries) pages.set(url, [...(pages.get(url) ?? []), entry]);
  return [...pages].map(([url, pageEntries]) => ({ url, entries: pageEntries }));
}

export function listMissingPrices() {
  const plans = PRODUCTS.flatMap(({ name, plans: productPlans }) => productPlans.filter(({ id, monthlyPrice }) => monthlyPrice === null && !isOtherPlan(id)).map((plan) => `${name} ${plan.name}`));
  const seats = TEAM_PLANS.filter(({ flatPrice }) => flatPrice === null)
    .flatMap(({ name, seats: seatTypes }) => seatTypes.filter(({ monthlyPrice, annualPrice }) => monthlyPrice === null && annualPrice === null).map((seat) => `${name} ${seat.name} seat`));
  const models = availableModels.filter(({ input, output }) => input === null || output === null).map(({ name }) => name);
  return [...plans, ...seats, ...models];
}

export function removeMarkup(page) {
  return page.replaceAll(/<(script|style)\b[\s\S]*?<\/\1>/gi, ' ').replaceAll(/<[^>]*>/g, ' ').replaceAll('&#36;', '$').replaceAll(/\s+/g, ' ');
}

export function hasAmount(text, amount) {
  const forms = [String(amount), amount.toFixed(2), amount.toLocaleString('en-US')].map((form) => form.replaceAll('.', '\\.'));
  return new RegExp(`\\$\\s?(${forms.join('|')})(?![\\d]|[.,]\\d)`).test(text);
}

export function evaluatePage({ url, entries }, { status, finalUrl, page }) {
  if (MISSING_STATUSES.has(status)) return { result: 'missing', affected: entries.map(({ entry }) => entry) };
  if (REFUSED_STATUSES.has(status)) return { result: 'refused', affected: entries.map(({ entry }) => entry) };
  if (status < 200 || status >= 300) return { result: 'failed', affected: entries.map(({ entry }) => entry), detail: `HTTP ${status}` };
  const text = removeMarkup(page);
  if (text.length < MINIMUM_PAGE_LENGTH) return { result: 'unreadable', affected: entries.map(({ entry }) => entry) };
  const missing = entries.flatMap(({ entry, amounts }) => amounts.filter((amount) => !hasAmount(text, amount)).map((amount) => `${entry} ($${amount})`));
  if (missing.length > 0) return { result: 'review', affected: missing };
  const removeHash = (address) => address.split('#')[0].replace(/\/$/, '');
  if (removeHash(finalUrl) !== removeHash(url)) return { result: 'moved', affected: entries.map(({ entry }) => entry), detail: finalUrl };
  return { result: entries.some(({ amounts }) => amounts.length > 0) ? 'found' : 'reachable', affected: [] };
}

async function readPage(source) {
  try {
    const response = await fetch(source.url, { headers: { 'User-Agent': GENERIC_CLIENT, Accept: 'text/html' }, signal: AbortSignal.timeout(TIMEOUT_MILLISECONDS) });
    return { ...source, ...evaluatePage(source, { status: response.status, finalUrl: response.url, page: await response.text() }) };
  } catch (error) {
    return { ...source, result: 'failed', affected: source.entries.map(({ entry }) => entry), detail: error.cause?.code ?? error.name };
  }
}

async function readPages(inventory) {
  const waiting = [...inventory];
  const checked = [];
  const readNext = async () => {
    while (waiting.length > 0) checked.push(await readPage(waiting.shift()));
  };
  await Promise.all(Array.from({ length: PARALLEL_REQUESTS }, readNext));
  return checked.sort((first, second) => first.url.localeCompare(second.url));
}

export function createReport(date, inventory, checkedPages) {
  const verifiedDates = { 'Plans and credits': CATALOG_VERIFIED, 'Model prices': MODEL_PRICES_VERIFIED, 'Cache rules': CACHE_RULES_VERIFIED };
  const ages = { fresh: 'Up to date', aging: 'Check soon', stale: 'Out of date' };
  const changes = availableModels.flatMap((model) => findAnnouncedChanges(model, date).map(({ from, description }) => `- ${from}: ${model.name}. ${description}`));
  const missing = listMissingPrices();
  const lines = ['# AI Cost Lab price check', '', `Source check ran on ${date}. This is not a verification date. Only a person who reads the page may change a verification date.`, '',
    '## Verification age', '', '| Catalog | Verified by a person | State |', '| --- | --- | --- |',
    ...Object.entries(verifiedDates).map(([name, verified]) => `| ${name} | ${verified} | ${ages[findPriceAge(verified, date)]} |`), '',
    '## Announced price changes', '', ...(changes.length ? changes : ['None.']), '',
    '## Entries without a public price', '', ...(missing.length ? missing.map((name) => `- ${name}`) : ['None.']), ''];
  if (checkedPages === null) return [...lines, '## Sources', '', `${inventory.length} official pages. They were not read, because the check ran offline.`, ''].join('\n');
  const moved = checkedPages.filter(({ result }) => result === 'moved');
  const needsPerson = checkedPages.filter(({ result }) => !['found', 'reachable', 'moved'].includes(result));
  return [...lines, '## Sources', '', `${checkedPages.length} official pages read, ${needsPerson.length} need a person. An amount that is missing from the page text can also mean that the page draws its prices with a script.`, '',
    ...needsPerson.map(({ url, result, detail, affected }) => `- **${RESULTS[result]}**${detail ? ` (${detail})` : ''}: ${url}\n  - Affected: ${affected.join(', ')}`), '',
    '### Redirected, amounts still found', '', ...moved.map(({ url, detail }) => `- ${url} now opens ${detail}`), '',
    '### No action found', '', ...checkedPages.filter((page) => !needsPerson.includes(page) && !moved.includes(page)).map(({ url, result }) => `- ${RESULTS[result]}: ${url}`), ''].join('\n');
}

async function run(options) {
  const date = new Date().toISOString().slice(0, 10);
  const inventory = createInventory(date);
  const report = createReport(date, inventory, options.includes('--offline') ? null : await readPages(inventory));
  const output = options.find((option) => option.startsWith('--output='))?.slice('--output='.length);
  if (output) await writeFile(output, report);
  else console.log(report);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) await run(process.argv.slice(2));
