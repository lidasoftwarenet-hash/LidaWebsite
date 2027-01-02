import assert from 'node:assert/strict';
import { readFile, readdir } from 'node:fs/promises';
import test from 'node:test';
import { models } from '../tools/ai-selector/data.js';
import { isPublicPath } from '../scripts/public-files.mjs';
import { findCacheWriteRule } from '../tools/ai-cost-lab/cache-rules.js';
import { applyScenario, calculateAgentRun, calculateAllowanceCost, calculateBreakEvenSessions, calculateCreditSaving, calculatePlanPrice, calculateSession,
  calculateStack, calculateTokenCost, canCompareScenario, findAssignment, findModel, listMissingPrices, listNeededStages, projectMonths } from '../tools/ai-cost-lab/cost-engine.js';
import { findBenefits, reviewSubscriptions } from '../tools/ai-cost-lab/findings.js';
import { formatEstimate, formatMoney, formatPrice, formatTotal } from '../tools/ai-cost-lab/format.js';
import { findNextPlan, findPlan, PRODUCTS } from '../tools/ai-cost-lab/plans.js';
import { createSlider, findActivePreset, findSliderValue, SESSION_PRESETS, SLIDER_STEPS } from '../tools/ai-cost-lab/workloads.js';
import { estimateBlockedWork, listResponses, simulatePull } from '../tools/ai-cost-lab/plug-simulator.js';
import { addApiProvider, addScenario, addSubscription, assignSource, changeNeed, createSampleState, createState, deleteSavedState, parseNumber, readSavedState, removeSource, sanitizeState, saveState,
  startPull, STORAGE_KEY, updateApiSpending, updatePull, updateSubscription } from '../tools/ai-cost-lab/state.js';

const TODAY = '2027-01-02';
const referenceSession = createState().session;
const sample = createSampleState(createState());

function assertClose(actual, expected, tolerance = 1e-9) {
  assert.ok(Math.abs(actual - expected) < tolerance, `${actual} is not ${expected}`);
}

function createStorage(entries = {}) {
  const values = new Map(Object.entries(entries));
  return { getItem: (key) => values.get(key) ?? null, setItem: (key, value) => values.set(key, value), removeItem: (key) => values.delete(key) };
}

const pullClaude = (changes, state = sample) => {
  const pulled = updatePull(startPull(state, 'claude'), changes);
  return simulatePull(pulled, pulled.pull, TODAY);
};
const findStage = (simulation, stageId) => simulation.stages.find((stage) => stage.stageId === stageId);

test('R1: annual price is spread over twelve months', () => {
  const [subscription] = updateSubscription(addSubscription(createState(), 'claude'), 'claude', { billing: 'annual' }).subscriptions;
  assertClose(calculatePlanPrice(subscription).amount, 200 / 12);
});

test('R2: included Copilot credits give a range', () => {
  assert.deepEqual(calculateAllowanceCost(10, findPlan('copilot-pro').allowance, 27), { lowest: 22, highest: 27 });
});

test('R3 and R4: a credit is deducted only after it is claimed', () => {
  const state = { ...sample, subscriptions: sample.subscriptions.slice(0, 1) };
  const claimed = updateSubscription(state, 'claude', { creditClaimed: true });
  assert.equal(calculateStack(state).monthly, 180);
  assert.equal(calculateStack(claimed).monthly, 100);
  assert.equal(calculateStack(updateApiSpending(claimed, 'Anthropic', { amount: 160 })).monthly, 160);
});

test('R5 and R6: agent sessions match the reference cases', () => {
  const calculate = (changes = {}) => calculateSession({ ...referenceSession, ...changes, date: TODAY });
  assertClose(calculate().cost, 0.8782);
  assert.deepEqual(calculate().tokens, { read: 3_332_000, written: 118_000, fresh: 0, output: 25_000 });
  assertClose(calculate({ isCached: false }).cost, 7.15);
  assertClose(calculate({ cacheMissEvery: 10 }).cost, 1.531);
  assertClose(calculate({ calls: 100 }).cost, 2.2132);
  assertClose(calculate({ modelId: 'claude-haiku-5-5' }).cost, 0.11745);
});

test('R7: an announced price starts on its date and not before', () => {
  const request = { modelId: 'gemini-3.8-flash', inputTokens: 100_000, cachedTokens: 0, outputTokens: 5_000, requests: 100 };
  assertClose(calculateTokenCost({ ...request, date: '2026-12-31' }).total, 9.375);
  assertClose(calculateTokenCost({ ...request, date: '2027-01-01' }).total, 18.75);
});

test('R8: blocked work uses the stated share of sessions', () => {
  assertClose(estimateBlockedWork(referenceSession, 'mostWeeks', TODAY), 17.564);
  assert.equal(estimateBlockedWork(referenceSession, 'unsure', TODAY), null);
});

test('R11: growth applies the monthly credit in each month', () => {
  const state = { ...sample, subscriptions: sample.subscriptions.slice(0, 1) };
  const sumApi = (stack) => projectMonths(stack, 10).reduce((sum, { monthly }) => sum + monthly - 100, 0);
  const claimed = updateSubscription(state, 'claude', { creditClaimed: true });
  assertClose(sumApi(state), 1710.74, 0.005);
  assertClose(sumApi(claimed), 545.94, 0.005);
  assert.equal(projectMonths(claimed, 10).find(({ monthly }) => monthly > 100).month, 4);
});

test('R12: long-context prices start above the threshold', () => {
  const request = { modelId: 'gpt-6.2-sol', cachedTokens: 0, outputTokens: 1_000, requests: 1, date: TODAY };
  assertClose(calculateTokenCost({ ...request, inputTokens: 272_000 }).total, 0.554);
  assertClose(calculateTokenCost({ ...request, inputTokens: 272_001 }).total, 1.103004);
});

test('R13: break-even sessions are rounded up', () => {
  assert.deepEqual([20, 100, 200].map((price) => calculateBreakEvenSessions(price, 0.8782)), [23, 114, 228]);
  assert.equal(calculateBreakEvenSessions(20, 0), null);
});

test('unverified cache-write prices give no result instead of a wrong one', () => {
  const model = models.find(({ provider }) => provider === 'Mistral') ?? models.find(({ id }) => id === 'mistral-5-flash');
  assert.equal(findCacheWriteRule(model, TODAY), null);
  const result = calculateSession({ ...referenceSession, modelId: model.id, date: TODAY });
  assert.equal(result.cost, null);
  assert.match(result.problem, /not been verified/);
});

test('Gemini 4 cache writes change on the announced date', () => {
  const model = findModel('gemini-4-carbon');
  assert.equal(findCacheWriteRule(model, '2027-01-11').multiplier, 1);
  assert.equal(findCacheWriteRule(model, '2027-01-12').multiplier, 1.25);
});

test('a session that outgrows the context has no price', () => {
  const result = calculateSession({ ...referenceSession, growthTokens: 100_000, date: TODAY });
  assert.equal(result.cost, null);
  assert.match(result.problem, /token/);
});

test('subagents add their own sessions', () => {
  const run = calculateAgentRun({ ...referenceSession, subagents: 2, subagentCalls: 50 }, TODAY);
  assertClose(run.cost, 0.8782 * 3);
});

test('a missing price is unknown and makes the total a minimum', () => {
  const state = updateSubscription(sample, 'chatgpt', { planId: 'chatgpt-other' });
  const stack = calculateStack(state);
  assert.equal(stack.monthly, 190);
  assert.equal(stack.isLowerBound, true);
  assert.equal(stack.lines.find(({ id }) => id === 'chatgpt').amount, null);
});

test('employer-paid plans stay out of the personal total', () => {
  const stack = calculateStack(updateSubscription(sample, 'claude', { payer: 'employer' }));
  assert.equal(stack.monthly, 110);
  assert.equal(stack.employerMonthly, 100);
});

test('credits never reduce ineligible or unexplained spending', () => {
  for (const channel of ['interactive', 'cloud', 'unsure']) {
    const state = updateSubscription(updateApiSpending(sample, 'Anthropic', { channel }), 'claude', { creditClaimed: true });
    assert.equal(calculateCreditSaving(state.subscriptions[0], state.apiSpending), 0);
    assert.equal(calculateStack(state).monthly, 210);
  }
});

test('benefits separate savings, questions and information', () => {
  const findCredit = (state) => findBenefits(state).find(({ id }) => id === 'credit:claude');
  assert.equal(findCredit(sample).status, 'saving');
  assert.equal(findCredit(sample).saving, 80);
  assert.equal(findCredit(updateApiSpending(sample, 'Anthropic', { channel: 'unsure' })).status, 'check');
  assert.equal(findCredit(updateApiSpending(sample, 'Anthropic', { channel: 'cloud' })).status, 'information');
  assert.equal(findCredit(removeSource(sample, 'api:Anthropic')).saving, null);
  assert.ok(findBenefits(updateApiSpending(sample, 'Anthropic', { channel: 'interactive' })).some(({ kind }) => kind === 'duplicate'));
});

test('overlap needs documented coverage of every stage', () => {
  assert.deepEqual(reviewSubscriptions(sample).map(({ productId }) => productId).sort(), ['chatgpt', 'claude']);
  const alone = { ...sample, subscriptions: sample.subscriptions.slice(0, 1) };
  assert.deepEqual(reviewSubscriptions(alone), []);
});

test('reaching a limit keeps the bill and cancelling removes it', () => {
  const limited = pullClaude({ event: 'limit' });
  const cancelled = pullClaude({ event: 'cancelled' });
  assert.equal(limited.difference, 0);
  assert.equal(findStage(limited, 'agent').status, 'paused');
  assert.equal(cancelled.difference, -100);
  assert.equal(cancelled.after.annual - cancelled.before.annual, -1200);
  assert.equal(findStage(cancelled, 'agent').status, 'uncovered');
});

test('a temporary loss changes the work and not the bill', () => {
  const outage = pullClaude({ event: 'outage' });
  assert.equal(outage.difference, 0);
  assert.equal(findStage(outage, 'chat').status, 'paused');
  assert.equal(findStage(outage, 'completion').status, 'active');
});

test('switching follows documented capabilities of the fallback', () => {
  const state = { ...sample, assignments: { review: 'chatgpt', automation: 'claude' } };
  const simulation = pullClaude({ response: 'switch', fallbackProductId: 'copilot' }, state);
  assert.equal(findStage(simulation, 'agent').status, 'moved');
  assert.equal(findStage(simulation, 'automation').status, 'uncertain');
  assert.equal(findStage(simulation, 'review').sourceId, 'chatgpt');
});

test('extra usage without an amount is unknown and not free', () => {
  const unknown = pullClaude({ response: 'pay' });
  assert.equal(unknown.after.isLowerBound, true);
  assert.ok(unknown.notes.some(({ kind }) => kind === 'unknown'));
  assert.equal(pullClaude({ response: 'pay', extraCost: 35 }).difference, 35);
  assertClose(pullClaude({ response: 'pay', limitFrequency: 'mostWeeks', usesLabEstimate: true }).difference, 17.564);
});

test('upgrading uses the next documented plan', () => {
  assert.equal(findNextPlan('claude-max').id, 'claude-ultra');
  assert.equal(pullClaude({ response: 'upgrade' }).difference, 100);
  const top = updateSubscription(sample, 'claude', { planId: 'claude-ultra' });
  const pulled = startPull(top, 'claude');
  assert.ok(!listResponses(pulled, pulled.pull).includes('upgrade'));
});

test('completions documented as unlimited survive a limit but not a cancellation', () => {
  const simulate = (event) => {
    const pulled = updatePull(startPull(sample, 'copilot'), { event });
    return findStage(simulatePull(pulled, pulled.pull, TODAY), 'completion').status;
  };
  assert.equal(simulate('limit'), 'active');
  assert.equal(simulate('cancelled'), 'uncovered');
});

test('cancelling a plan with a claimed credit shows the real saving', () => {
  const claimed = updateSubscription(sample, 'claude', { creditClaimed: true });
  const simulation = pullClaude({ event: 'cancelled' }, claimed);
  assert.equal(simulation.difference, -20);
  assert.ok(simulation.notes.some(({ text }) => text.includes('You save $20 a month, not $100')));
});

test('scenarios do not change the current stack', () => {
  const scenario = { ...addScenario(sample).scenarios[0], planChanges: { claude: 'claude-pro', chatgpt: 'removed' }, apiMultiplier: 2, priceChangePercent: 10 };
  const before = structuredClone(sample);
  assertClose(calculateStack(applyScenario(sample, scenario)).monthly, 22 + 11 + 160);
  assert.deepEqual(sample, before);
});

test('scenario templates start from the current stack', () => {
  const calculate = (templateId) => calculateStack(applyScenario(sample, addScenario(sample, templateId).scenarios[0])).monthly;
  assert.equal(calculate('blank'), 210);
  assert.equal(calculate('doubleApi'), 290);
  assertClose(calculate('priceRise'), 130 * 1.2 + 80);
  assert.equal(calculate('dropLargest'), 110);
});

test('sliders cover their range and stay close to typed values', () => {
  for (const [name, minimum, maximum] of [['calls', 1, 300], ['startTokens', 1_000, 200_000], ['apiMultiplier', 0, 5], ['priceChangePercent', -50, 100]]) {
    assert.equal(findSliderValue(name, 0), minimum);
    assert.equal(findSliderValue(name, SLIDER_STEPS), maximum);
  }
  assertClose(findSliderValue('startTokens', createSlider('startTokens', 20_000, '').position), 20_000, 1_000);
  assert.equal(createSlider('calls', 2_000, '').position, SLIDER_STEPS);
});

test('the default session is the feature example', () => {
  assert.equal(findActivePreset(SESSION_PRESETS, referenceSession), 'feature');
  assert.equal(findActivePreset(SESSION_PRESETS, { ...referenceSession, calls: 51 }), null);
  for (const { values } of Object.values(SESSION_PRESETS)) assert.ok(calculateSession({ ...referenceSession, ...values, date: TODAY }).cost > 0);
});

test('assignments fall back when their tool is removed', () => {
  const state = { ...sample, assignments: { agent: 'chatgpt' } };
  assert.equal(findAssignment(state, 'agent').sourceId, 'chatgpt');
  assert.equal(findAssignment(removeSource(state, 'chatgpt'), 'agent').sourceId, 'claude');
});

test('number fields reject unusable input with a reason', () => {
  assert.deepEqual(parseNumber('', 'price'), { value: null, problem: null });
  assert.equal(parseNumber('0', 'price').value, 0);
  assert.equal(parseNumber('20,000', 'tokens').value, 20_000);
  assert.equal(parseNumber('1,250.50', 'price').value, 1250.5);
  for (const [text, limit] of [['1,5', 'price'], ['20,00', 'tokens'], ['-1', 'price'], ['abc', 'price'], ['1.5', 'calls'], ['', 'calls'], ['Infinity', 'tokens'], ['99999999', 'tokens']]) {
    assert.ok(parseNumber(text, limit).problem, `${text} should be rejected`);
  }
});

test('saved state is validated, restored and deleted', () => {
  const storage = createStorage();
  assert.equal(readSavedState(storage).isRemembered, false);
  assert.equal(saveState(storage, sample), true);
  assert.deepEqual(readSavedState(storage).state, sample);
  assert.equal(deleteSavedState(storage), true);
  assert.equal(storage.getItem(STORAGE_KEY), null);
  assert.ok(readSavedState(createStorage({ [STORAGE_KEY]: '{broken' })).problem);
  const hostile = sanitizeState({ schemaVersion: 1, subscriptions: [null, { productId: 'claude', planId: '<script>' }, { productId: 'zed', planId: 'zed-pro', priceOverride: -5 }],
    apiSpending: [{ provider: 'constructor' }], pull: { productId: 'claude' }, scenarios: [{ planChanges: { claude: 'x' } }] });
  assert.deepEqual(hostile.subscriptions.map(({ planId, priceOverride }) => [planId, priceOverride]), [['zed-pro', null]]);
  assert.deepEqual([hostile.apiSpending, hostile.pull, hostile.scenarios[0].planChanges], [[], null, {}]);
});

test('blocked storage is reported instead of hidden', () => {
  const blocked = { getItem() { throw new Error('blocked'); }, setItem() { throw new Error('blocked'); }, removeItem() { throw new Error('blocked'); } };
  assert.ok(readSavedState(blocked).problem);
  assert.equal(saveState(blocked, sample), false);
  assert.equal(deleteSavedState(blocked), false);
});

test('the plan catalog is complete and consistent', () => {
  const planIds = PRODUCTS.flatMap(({ plans }) => plans.map(({ id }) => id));
  assert.equal(new Set(planIds).size, planIds.length);
  for (const product of PRODUCTS) {
    assert.match(product.sourceUrl, /^https:\/\//);
    assert.ok(product.plans.some(({ monthlyPrice }) => monthlyPrice > 0));
    for (const plan of product.plans) {
      assert.ok(plan.documentedStages.every((stageId) => !plan.excludedStages.includes(stageId)), plan.id);
      if (plan.annualPrice !== null) assert.ok(plan.annualPrice < plan.monthlyPrice * 12, plan.id);
    }
  }
});

test('money keeps small amounts visible', () => {
  assert.deepEqual([0, 0.8782, 20, 17.564, -80, 0.00001].map(formatMoney), ['$0', '$0.8782', '$20', '$17.56', '-$80', 'under $0.0001']);
});

test('new visitors get the dark theme and a chosen theme is kept', () => {
  assert.equal(createState().theme, 'dark');
  assert.equal(sanitizeState({ ...createState(), theme: 'light' }).theme, 'light');
  assert.equal(sanitizeState({ ...createState(), theme: 'system' }).theme, 'system');
  assert.equal(sanitizeState({ ...createState(), theme: 'neon' }).theme, 'dark');
});

test('a missing price is never shown as zero or as free', () => {
  const unpriced = addApiProvider(createState(), 'OpenAI');
  const stack = calculateStack(unpriced);
  assert.deepEqual(listMissingPrices(unpriced), ['api:OpenAI']);
  assert.equal(formatTotal(stack.monthly, stack.isLowerBound), 'Unknown');
  assert.equal(formatTotal(190, true), '$190+');
  assert.equal(formatTotal(190, false), '$190');
  assert.equal(formatPrice(0), 'Free');
  const free = calculateStack(updateSubscription(addSubscription(createState(), 'copilot'), 'copilot', { planId: 'copilot-free' }));
  assert.equal(free.isLowerBound, false);
  assert.equal(formatTotal(free.monthly, free.isLowerBound), '$0');
});

test('estimates use readable precision', () => {
  assert.equal(formatEstimate(0.8782), '$0.88');
  assert.equal(formatEstimate(0.0042), '$0.0042');
  assert.equal(formatEstimate(1053.84), '$1,054');
});

test('work that is not needed is never reported as lost', () => {
  const withoutPlanning = changeNeed(sample, 'chat', false);
  assert.equal(listNeededStages(withoutPlanning).length, listNeededStages(sample).length - 1);
  const simulation = pullClaude({}, withoutPlanning);
  assert.equal(findStage(simulation, 'chat'), undefined);
  assert.deepEqual(changeNeed(withoutPlanning, 'chat', true).unneededStages, []);
  assert.ok(!sanitizeState(JSON.parse(JSON.stringify(withoutPlanning))).unneededStages.includes('unknown'));
  assert.deepEqual(sanitizeState({ ...sample, unneededStages: ['chat', 'unknown'] }).unneededStages, ['chat']);
});

test('choosing a tool for unneeded work marks it as needed again', () => {
  const restored = assignSource(changeNeed(sample, 'chat', false), 'chat', 'chatgpt');
  assert.equal(findAssignment(restored, 'chat').sourceId, 'chatgpt');
});

test('scenarios are compared only when a missing price cannot change the result', () => {
  const unpriced = addApiProvider(sample, 'OpenAI');
  const doubled = addScenario(unpriced, 'doubleApi').scenarios[0];
  assert.equal(canCompareScenario(unpriced, doubled), false);
  assert.equal(canCompareScenario(sample, addScenario(sample, 'doubleApi').scenarios[0]), true);
  assert.equal(canCompareScenario(unpriced, addScenario(unpriced).scenarios[0]), true);
});

test('the prototype is not published, linked, tracked or connected', async () => {
  assert.equal(isPublicPath('tools/ai-cost-lab'), false);
  const directory = new URL('../tools/ai-cost-lab/', import.meta.url);
  const page = await readFile(new URL('index.html', directory), 'utf8');
  assert.match(page, /noindex, nofollow/);
  assert.match(page, /connect-src 'none'/);
  const scripts = (await readdir(directory)).filter((name) => name.endsWith('.js'));
  for (const name of scripts) {
    const source = await readFile(new URL(name, directory), 'utf8');
    assert.doesNotMatch(source, /fetch\(|XMLHttpRequest|sendBeacon|analytics\.js|adsbygoogle|history\.(push|replace)State|location\./, name);
  }
  for (const file of ['../sitemap.xml', '../index.html', '../components/site-nav-v2.js', '../components/site-footer-v2.js', '../llms.txt']) {
    assert.doesNotMatch(await readFile(new URL(file, import.meta.url), 'utf8'), /ai-cost-lab/, file);
  }
});
