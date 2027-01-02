import assert from 'node:assert/strict';
import test from 'node:test';
import { createSnapshot } from '../tools/ai-cost-lab/checkup.js';
import { calculateStack } from '../tools/ai-cost-lab/cost-engine.js';
import { optimizeStack } from '../tools/ai-cost-lab/optimizer.js';
import { PRODUCTS } from '../tools/ai-cost-lab/plans.js';
import { createReportData, listPotentialSavings, listReportSections } from '../tools/ai-cost-lab/report-data.js';
import { createReportBlocks } from '../tools/ai-cost-lab/report-document.js';
import { paginate } from '../tools/ai-cost-lab/report-pages.js';
import { evaluateScenario } from '../tools/ai-cost-lab/scenarios.js';
import { createCsv, listSpreadsheets } from '../tools/ai-cost-lab/spreadsheets.js';
import { addCustomTool, addScenario, addSubscription, addTeamPlan, createSampleState, createState, MAXIMUM_SCENARIOS, sanitizeState, saveSnapshot, updateScenario, updateSubscription } from '../tools/ai-cost-lab/state.js';
import { createExport, findCatalogChanges, readExport } from '../tools/ai-cost-lab/transfer.js';

const TODAY = '2027-01-02';
const sample = createSampleState(createState());
const unpriced = updateSubscription(sample, 'chatgpt', { planId: 'chatgpt-other' });
const claimed = updateSubscription(sample, 'claude', { creditClaimed: true });
const listIds = (items) => items.map(({ id }) => id);
const findSheet = (state, id) => listSpreadsheets(createReportData(state, TODAY)).find((spreadsheet) => spreadsheet.id === id);
const readColumn = ({ columns, rows }, name) => rows.map((cells) => cells[columns.indexOf(name)]);
const sum = (amounts) => amounts.reduce((total, amount) => total + (amount ?? 0), 0);

function writeReport(state, sectionIds) {
  const data = createReportData(state, TODAY);
  const blocks = createReportBlocks(data, { title: 'Report', sectionIds: sectionIds ?? listIds(listReportSections(data)) });
  const read = (value) => String(value?.text ?? value ?? '');
  return blocks.map(({ content, columns, rows }) => (rows ? [...columns.map(({ label }) => label), ...rows.flatMap(({ cells }) => cells.map(read))].join('|') : read(content))).join('\n');
}

test('exported totals are the totals of the shared engine', () => {
  for (const state of [sample, claimed, updateSubscription(sample, 'copilot', { payer: 'employer' }), updateSubscription(sample, 'chatgpt', { priceOverride: 17.35 })]) {
    const { monthly, gross } = calculateStack(state);
    const costs = findSheet(state, 'costs');
    assert.equal(sum(readColumn(costs, 'Net monthly cost to you')).toFixed(6), monthly.toFixed(6));
    const mine = costs.rows.filter((cells) => cells[costs.columns.indexOf('Paid by')] === 'Me');
    assert.equal(sum(mine.map((cells) => cells[costs.columns.indexOf('Monthly cost before credits')])).toFixed(6), gross.toFixed(6));
    assert.equal(sum(readColumn(costs, 'Applied credits a month')).toFixed(6), (gross - monthly).toFixed(6));
  }
  assert.match(writeReport(claimed), /You pay\|\|\$130\|\$1,560/);
  assert.match(writeReport(claimed), /Before credits\|\|\$210\|\$2,520/);
});

test('scenario and optimizer rows repeat the results of their labs', () => {
  const state = addScenario(addScenario(sample, 'dropLargest'), 'priceRise');
  const sheet = findSheet(state, 'scenarios');
  const scenarios = state.scenarios.map((scenario) => evaluateScenario(state, scenario, TODAY));
  const { alternatives } = optimizeStack(state, TODAY);
  assert.deepEqual(readColumn(sheet, 'Net monthly cost'), [210, ...scenarios.map(({ costs }) => costs.monthly), ...alternatives.map(({ costs }) => costs.monthly)]);
  assert.deepEqual(readColumn(sheet, 'Estimated monthly savings').slice(1), [...scenarios.map(({ difference }) => -difference), ...alternatives.map(({ saving }) => saving)]);
  assert.ok(readColumn(sheet, 'Assumptions').slice(1).every((text) => text.length > 0));
});

test('an unknown price stays empty and marks every total as a minimum', () => {
  const costs = findSheet(unpriced, 'costs');
  const index = readColumn(costs, 'Tool').indexOf('ChatGPT');
  for (const name of ['Monthly cost before credits', 'Net monthly cost to you', 'Net yearly cost to you']) assert.equal(readColumn(costs, name)[index], null);
  assert.equal(readColumn(costs, 'Price status')[index], 'Price missing');
  assert.match(createCsv(costs), /OpenAI,ChatGPT,Other or older plan,Monthly,,0,,,Price missing/);
  const report = writeReport(addScenario(unpriced, 'priceRise'));
  assert.match(report, /ChatGPT Other or older plan\|Price missing\|Unknown\|Unknown/);
  assert.match(report, /You pay\|\|\$190\+\|\$2,280\+/);
  assert.doesNotMatch(report, /NaN|undefined|null|Infinity/);
});

test('spreadsheets escape text and cannot start a formula', () => {
  const columns = ['Text'];
  const write = (value) => createCsv({ columns, rows: [[value]] }).split('\r\n')[1];
  assert.ok(createCsv({ columns, rows: [] }).startsWith('\uFEFFText\r\n'));
  for (const dangerous of ['=1+1', '+1', '-1', '@SUM(A1)', ' =1', '\u00a0=1', '\uFF1D1']) assert.ok(write(dangerous).replace(/^"/, '').startsWith("'"), dangerous);
  assert.equal(write('\t=1'), '"\'\t=1"');
  assert.equal(write('=HYPERLINK("http://x","y")'), '"\'=HYPERLINK(""http://x"",""y"")"');
  assert.deepEqual([write('a,b'), write('say "hi"'), write('Zoë 工具'), write(-20), write(0.1 + 0.2), write(null), write(Number.NaN)], ['"a,b"', '"say ""hi"""', 'Zoë 工具', '-20', '0.3', '', '']);
  const named = updateScenario(addScenario(sample, 'priceRise'), 1, { name: '=cmd|calc' });
  assert.match(createCsv(findSheet(named, 'scenarios')), /,'=cmd\|calc,/);
  assert.equal(new Set(listSpreadsheets(createReportData(named, TODAY)).flatMap(({ columns: names, rows }) => rows.map((cells) => cells.length - names.length))).size, 1);
});

test('only parts with data are offered', () => {
  const listSections = (state) => listIds(listReportSections(createReportData(state, TODAY)));
  assert.deepEqual(listSections(createState()), ['assumptions']);
  assert.deepEqual(listSpreadsheets(createReportData(createState(), TODAY)), []);
  const inSample = listSections(sample);
  for (const id of ['scenarios', 'roi', 'team', 'history']) assert.ok(!inSample.includes(id), id);
  const full = saveSnapshot(addTeamPlan(addScenario({ ...sample, roi: { ...sample.roi, tasks: 40, savedMinutes: 30, reviewMinutes: 8, correctionMinutes: 5, hourlyValue: 50 } }, 'priceRise'), 'claude-team'), createSnapshot(sample, TODAY));
  for (const id of ['scenarios', 'roi', 'team', 'history']) assert.ok(listSections(full).includes(id), id);
  const report = writeReport(full, ['expenses']);
  assert.match(report, /Monthly and yearly expenses/);
  assert.doesNotMatch(report, /Budget Optimizer|ROI calculation|Potential savings/);
});

test('sample data is marked in every file', () => {
  assert.match(writeReport(sample), /Demonstration report/);
  assert.ok(listSpreadsheets(createReportData(sample, TODAY)).every((sheet) => readColumn(sheet, 'Data').every((value) => value === 'Demonstration data')));
  assert.equal(readExport(createExport(sample, TODAY)).state.isSample, true);
  const own = { ...sample, isSample: false };
  assert.doesNotMatch(writeReport(own), /Demonstration/);
  assert.ok(readColumn(findSheet(own, 'costs'), 'Data').every((value) => value === 'Your data'));
});

test('potential savings stay separate from the bill', () => {
  const data = createReportData(addScenario(sample, 'dropLargest'), TODAY);
  const savings = listPotentialSavings(data, listIds(listReportSections(data)));
  assert.deepEqual(savings.map(({ sectionId }) => sectionId).sort(), ['benefits', 'optimizer', 'scenarios']);
  assert.ok(savings.every(({ saving }) => saving > 0));
  assert.equal(data.stack.monthly, 210);
  assert.deepEqual(listPotentialSavings(data, ['expenses']), []);
});

test('hostile names stay text in the report', () => {
  const state = updateScenario(addScenario(sample, 'priceRise'), 1, { name: '<img src=x onerror=1>' });
  const data = createReportData(state, TODAY);
  const blocks = createReportBlocks(data, { title: '<script>alert(1)</script>', sectionIds: ['scenarios'] });
  assert.ok(blocks.every(({ content }) => !/<script|<img/.test(content?.text ?? '')));
});

test('pages never overflow, lose a row or leave a heading alone', () => {
  const capacity = 900;
  const rows = Array.from({ length: 70 }, (_, index) => 30 + (index % 3) * 18);
  const measures = [{ height: 300 }, { height: 560 }, { height: 40, keepsNext: true }, { height: 30, keepsNext: true }, { rows, frame: 50, lastRows: 4 }, { height: 20, keepsNext: true }, { rows: [30, 30, 30, 30], frame: 40, lastRows: 4 }, { height: 880 }];
  const pages = paginate(measures, capacity);
  const measure = ({ index, start, end }) => (measures[index].rows ? measures[index].frame + sum(measures[index].rows.slice(start, end)) : measures[index].height);
  for (const entries of pages) {
    assert.ok(sum(entries.map(measure)) <= capacity);
    assert.ok(!measures[entries.at(-1).index].keepsNext);
  }
  const parts = pages.flat().filter(({ index }) => index === 4);
  assert.deepEqual(parts.flatMap(({ start, end }) => rows.slice(start, end)), rows);
  assert.ok(parts.at(-1).end - parts.at(-1).start >= 4);
  assert.deepEqual([...new Set(pages.flat().map(({ index }) => index))], measures.map((_, index) => index));
});

test('a large stack with ten scenarios exports without gaps', () => {
  let state = PRODUCTS.reduce((result, { id }) => (result.subscriptions.some(({ productId }) => productId === id) ? result : addSubscription(result, id)), sample);
  for (let index = 0; index < 6; index += 1) state = addCustomTool(state, `Own tool ${index}`).state;
  for (let index = 0; index < MAXIMUM_SCENARIOS; index += 1) state = addScenario(state, index % 2 ? 'priceRise' : 'doubleApi');
  const sheet = findSheet(state, 'costs');
  assert.equal(sheet.rows.length, PRODUCTS.length + 6 + 1);
  assert.equal(readColumn(findSheet(state, 'scenarios'), 'Kind').filter((kind) => kind === 'Hypothetical').length, MAXIMUM_SCENARIOS);
  assert.doesNotMatch(writeReport(state), /NaN|undefined|Infinity/);
});

test('a backup states its catalogs, and reports what an import changes', () => {
  const text = createExport(sample, TODAY);
  const source = JSON.parse(text);
  for (const field of ['planPricesVerified', 'modelPricesVerified', 'cacheRulesVerified']) assert.match(source[field], /^\d{4}-\d\d-\d\d$/);
  assert.deepEqual(findCatalogChanges(readExport(text)), []);
  const older = readExport(JSON.stringify({ format: source.format, schemaVersion: 1, exportedOn: '2026-12-01', planPricesVerified: '2026-12-01', state: sample }));
  assert.deepEqual([older.state, older.isComplete], [sample, true]);
  assert.deepEqual(findCatalogChanges(older).map(({ name, previous }) => [name, previous]), [['Plan prices', '2026-12-01']]);
  const damaged = readExport(JSON.stringify({ ...source, exportedOn: '<b>', state: { ...sample, budget: -4, unknown: 1 } }));
  assert.deepEqual([damaged.isComplete, damaged.exportedOn, damaged.state.budget, damaged.state.unknown], [false, null, null, undefined]);
  assert.equal(damaged.stack.monthly, 210);
});

test('a prototype key or deep nesting in a file changes nothing', () => {
  const polluted = readExport(`{"format":"lida-ai-cost-lab","schemaVersion":1,"__proto__":{"isAdmin":true},"state":{"schemaVersion":1,"__proto__":{"budget":5},"constructor":{"prototype":{"x":1}}}}`);
  assert.equal(polluted.problem, null);
  assert.deepEqual([{}.isAdmin, {}.budget, {}.x, polluted.isComplete], [undefined, undefined, undefined, false]);
  assert.deepEqual(polluted.state, sanitizeState({ schemaVersion: 1 }));
  const depth = 40_000;
  const nested = readExport(`{"format":"lida-ai-cost-lab","schemaVersion":1,"state":{"schemaVersion":1,"scenarios":${'['.repeat(depth)}${']'.repeat(depth)}}}`);
  assert.ok(nested.problem || nested.isComplete === false);
});
