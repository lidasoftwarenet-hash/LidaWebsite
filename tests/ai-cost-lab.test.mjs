import assert from 'node:assert/strict';
import { readFile, readdir } from 'node:fs/promises';
import test from 'node:test';
import { models } from '../tools/ai-selector/data.js';
import { isPublicPath } from '../scripts/public-files.mjs';
import { findCachePolicy, isCachingSupported } from '../tools/ai-cost-lab/cache-rules.js';
import { availableModels, applyScenario, calculateAllowanceCost, calculateBreakEvenSessions, calculateCreditSaving, calculatePlanPrice, calculateSession,
  calculateStack, calculateTokenCost, canCompareScenario, countFittingCalls, estimateAgentRun, estimateTokenCost, findAssignment, findModel, findPrices, listMissingPrices, listNeededStages, projectMonths } from '../tools/ai-cost-lab/cost-engine.js';
import { findBenefits, reviewSubscriptions } from '../tools/ai-cost-lab/findings.js';
import { formatEstimate, formatMoney, formatPrice, formatTotal } from '../tools/ai-cost-lab/format.js';
import { findNextPlan, findPlan, PRODUCTS } from '../tools/ai-cost-lab/plans.js';
import { createSlider, findActivePreset, findSliderValue, SESSION_PRESETS, SLIDER_STEPS } from '../tools/ai-cost-lab/workloads.js';
import { estimateBlockedWork, listResponses, simulatePull } from '../tools/ai-cost-lab/plug-simulator.js';
import { addApiProvider, addScenario, addSubscription, assignSource, changeNeed, createSampleState, createState, deleteSavedState, parseNumber, readSavedState, removeCustomPrices, removeSource, sanitizeState, saveState,
  startPull, STORAGE_KEY, updateApiSpending, updateCustomPrice, updatePull, updateSubscription } from '../tools/ai-cost-lab/state.js';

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
  assertClose(estimateBlockedWork(referenceSession, 'mostWeeks', TODAY).amount, 17.564);
  assert.deepEqual(estimateBlockedWork(referenceSession, 'unsure', TODAY), { amount: null, missing: 'frequency', isCacheLeftOut: false });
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

const estimateSession = (changes, customPrices) => estimateAgentRun({ ...referenceSession, ...changes }, TODAY, customPrices);
const CACHE_STATUS_BY_MODEL = {
  unverified: ['qwen4-max', 'qwen4-35b-a3b', 'qwen3.8-flash', 'qwen3.7-plus', 'qwen3.8-max', 'qwen3.7-max', 'llama-4-scout', 'llama-4-maverick'],
  unsupported: ['mistral-small-2603', 'command-a-plus-05-2026', 'command-a-03-2025', 'command-r-plus-08-2024'],
};

test('every active catalog model has the expected caching status and an official source', () => {
  for (const model of availableModels) {
    const { status, writeMultiplier, sourceUrl } = findCachePolicy(model, TODAY);
    const expected = Object.keys(CACHE_STATUS_BY_MODEL).find((name) => CACHE_STATUS_BY_MODEL[name].includes(model.id)) ?? 'documented';
    assert.equal(status, expected, model.id);
    assert.equal(writeMultiplier !== null, status === 'documented', model.id);
    if (model.host !== 'Self-hosted') assert.match(sourceUrl, /^https:\/\//, model.id);
  }
});

test('Command A has no official price, so it is unknown until the visitor enters one', () => {
  const token = { ...createState().token, modelId: 'command-a-03-2025' };
  assert.equal(estimateTokenCost(token, TODAY).result.total, null);
  const entered = estimateTokenCost(token, TODAY, { 'command-a-03-2025': { input: 2.5, output: 10 } });
  assert.ok(entered.result.total > 0);
  assert.deepEqual([findModel('qwen4-35b-a3b').input, findModel('qwen4-35b-a3b').output], [0.06, 0.36]);
});

test('every active catalog model shows all results that its prices allow', () => {
  for (const model of availableModels) {
    const shortSession = { modelId: model.id, calls: 5 };
    const { run, withoutCache, usesCache, cacheProblem } = estimateSession(shortSession);
    const isPriced = model.input !== null && model.output !== null;
    const { status } = findCachePolicy(model, TODAY);
    assert.equal(run.cost > 0, isPriced, model.id);
    assert.equal(withoutCache.cost > 0, isPriced, model.id);
    assert.ok(withoutCache.main.tokens.fresh > 0, model.id);
    assert.equal(usesCache, isPriced && status === 'documented', model.id);
    assert.equal(cacheProblem !== null, isPriced && status === 'unverified', model.id);
    if (!isPriced) assert.equal(run.problem.kind, 'price', model.id);
    const { result, problem } = estimateTokenCost({ modelId: model.id, inputTokens: 20_000, cachedTokens: 10_000, outputTokens: 1_000, requests: 10 }, TODAY);
    assert.equal(result.total > 0, isPriced, model.id);
    assert.equal(problem === null, isPriced && status !== 'unverified', model.id);
  }
});

test('long requests keep their cached price on every model with documented caching', () => {
  for (const model of availableModels.filter(({ tier, input }) => tier && input !== null)) {
    const prices = findPrices(model, { inputTokens: model.tier.above + 1, outputTokens: 1_000, date: TODAY });
    assert.equal(prices.input, model.tier.input, model.id);
    assert.equal(prices.cached === null, findCachePolicy(model, TODAY).status !== 'documented', model.id);
  }
  assertClose(findPrices(findModel('gpt-5.6-sol'), { inputTokens: 300_000, date: TODAY }).cached, 1);
});

test('a separate cache-write fee is charged only where it is documented', () => {
  const findWriteShare = (modelId) => {
    const prices = findPrices(findModel(modelId), { date: TODAY });
    return prices.write / prices.input;
  };
  for (const modelId of ['claude-sonnet-5-6', 'gpt-6.2-sol', 'gpt-5.6-luna']) assertClose(findWriteShare(modelId), 1.25);
  for (const modelId of ['deepseek-flash', 'grok-4.7', 'mistral-5-flash', 'zai-glm-5-4', 'openai/gpt-oss-120b', 'MiniMax-M4', 'kimi-k3.2-flash', 'gemini-3.8-flash']) assertClose(findWriteShare(modelId), 1);
});

test('a missing cache price leaves only the cache results unknown', () => {
  const estimate = estimateSession({ modelId: 'qwen4-max' });
  assert.deepEqual(estimate.cacheProblem, { kind: 'cachePrice', missing: ['cached', 'write'], modelId: 'qwen4-max' });
  assert.equal(estimate.usesCache, false);
  assert.equal(estimate.run.cost, estimateSession({ modelId: 'qwen4-max', isCached: false }).run.cost);
  assertClose(estimate.run.cost, (3_450_000 * 1.5 + 25_000 * 4.5) / 1_000_000);
  assert.equal(estimate.run.main.callCosts.length, 50);
  const token = { modelId: 'qwen4-max', inputTokens: 20_000, cachedTokens: 10_000, outputTokens: 1_000, requests: 10 };
  assert.deepEqual(estimateTokenCost(token, TODAY).problem, { kind: 'cachePrice', missing: ['cached'] });
  assertClose(estimateTokenCost(token, TODAY).result.total, 0.345);
});

test('a model without caching is calculated in full and is not reported as a missing price', () => {
  const model = findModel('mistral-small-2603');
  assert.equal(isCachingSupported(model, TODAY), false);
  const estimate = estimateSession({ modelId: model.id });
  assert.equal(estimate.cacheProblem, null);
  assert.equal(estimate.run.cost, estimateSession({ modelId: model.id, isCached: false }).run.cost);
  const { result, problem, usesCache } = estimateTokenCost({ modelId: model.id, inputTokens: 20_000, cachedTokens: 10_000, outputTokens: 0, requests: 1 }, TODAY);
  assert.equal(problem, null);
  assert.equal(usesCache, false);
  assertClose(result.total, 0.003);
});

test('a model without a list price counts tokens and never shows zero dollars', () => {
  const { run } = estimateSession({ modelId: 'llama-4-scout' });
  assert.equal(run.cost, null);
  assert.deepEqual(run.problem, { kind: 'price', missing: ['input', 'output'], modelId: 'llama-4-scout' });
  assert.equal(run.main.tokens.output, 25_000);
  assert.deepEqual(estimateSession({ modelId: 'llama-4-scout' }, { 'llama-4-scout': { input: 1 } }).run.problem.missing, ['output']);
});

test('entered prices fill gaps, apply to one model and leave the catalog alone', () => {
  const catalogBefore = JSON.stringify(models);
  let state = updateCustomPrice(createState(), 'qwen4-max', 'cached', 0.15);
  assert.deepEqual(estimateSession({ modelId: 'qwen4-max' }, state.customPrices).cacheProblem.missing, ['write']);
  state = updateCustomPrice(state, 'qwen4-max', 'write', 1.875);
  const estimate = estimateSession({ modelId: 'qwen4-max' }, state.customPrices);
  assert.equal(estimate.cacheProblem, null);
  assertClose(estimate.run.cost, (3_332_000 * 0.15 + 118_000 * 1.875 + 25_000 * 4.5) / 1_000_000);
  assert.ok(estimate.run.cost < estimate.withoutCache.cost);
  assert.equal(estimateSession({ modelId: 'qwen3.8-max' }, state.customPrices).cacheProblem.missing.length, 2);
  assert.equal(JSON.stringify(models), catalogBefore);
  assert.deepEqual(removeCustomPrices(state, 'qwen4-max').customPrices, {});
  const emptied = updateCustomPrice(updateCustomPrice(state, 'qwen4-max', 'write', null), 'qwen4-max', 'cached', null);
  assert.deepEqual(emptied.customPrices, {});
});

test('an entered zero is a price, an empty field is not', () => {
  const free = { 'llama-4-scout': { input: 0, output: 0 } };
  assert.equal(estimateSession({ modelId: 'llama-4-scout' }, free).run.cost, 0);
  const input = updateCustomPrice(createState(), 'claude-sonnet-5-6', 'input', 1).customPrices;
  const prices = findPrices(findModel('claude-sonnet-5-6'), { customPrices: input, date: TODAY });
  assertClose(prices.write, 1.25);
  assertClose(prices.cached, 0.1);
});

test('saved prices are checked before use', () => {
  const customPrices = { 'qwen4-max': { cached: 0.15, write: -1, output: 'free', unknown: 2 }, 'missing-model': { input: 1 }, 'deepseek-flash': { input: null } };
  assert.deepEqual(sanitizeState({ ...createState(), customPrices }).customPrices, { 'qwen4-max': { cached: 0.15 } });
  assert.deepEqual(sanitizeState({ ...createState(), customPrices: undefined }).customPrices, {});
  const saved = updateCustomPrice(createState(), 'qwen4-max', 'write', 1.9);
  assert.deepEqual(sanitizeState(JSON.parse(JSON.stringify(saved))), saved);
});

test('switching models keeps every input, including the caching choice', () => {
  const session = { ...referenceSession, calls: 33, cacheMissEvery: 7 };
  const before = estimateAgentRun(session, TODAY).run.cost;
  for (const modelId of ['mistral-small-2603', 'qwen4-max', 'llama-4-scout']) {
    const restored = sanitizeState({ ...createState(), session: { ...session, modelId } }).session;
    assert.deepEqual(restored, { ...session, modelId });
    assert.equal(estimateAgentRun({ ...restored, modelId: session.modelId }, TODAY).run.cost, before);
  }
});

test('a session that outgrows the context is calculated up to the last call that fits', () => {
  const session = { ...referenceSession, growthTokens: 100_000 };
  const model = findModel(session.modelId);
  const callLimit = countFittingCalls(model, session);
  const estimate = estimateAgentRun(session, TODAY);
  assert.equal(callLimit, 10);
  assert.equal(estimate.callLimit, callLimit);
  assert.equal(estimate.contextProblem.kind, 'context');
  assert.equal(estimate.run.main.callCosts.length, callLimit);
  assert.ok(estimate.run.cost > 0);
  assert.equal(calculateSession({ ...session, calls: callLimit + 1, date: TODAY }).cost, null);
  const tooLong = estimateAgentRun({ ...session, startTokens: 1_500_000 }, TODAY);
  assert.equal(tooLong.callLimit, 0);
  assert.equal(tooLong.run.cost, null);
});

test('blocked work falls back to the price without caching and says why a number is missing', () => {
  const estimate = (changes) => estimateBlockedWork({ ...referenceSession, ...changes }, 'mostWeeks', TODAY);
  const qwen = estimate({ modelId: 'qwen4-max' });
  assert.equal(qwen.isCacheLeftOut, true);
  assertClose(qwen.amount, estimateSession({ modelId: 'qwen4-max' }).run.cost * 20);
  assert.equal(estimate({ modelId: 'llama-4-scout' }).missing, 'price');
  assert.equal(estimate({ growthTokens: 100_000 }).missing, 'context');
});

test('Gemini 4 cache writes change on the announced date', () => {
  const model = findModel('gemini-4-carbon');
  assert.equal(findCachePolicy(model, '2027-01-11').writeMultiplier, 1);
  assert.equal(findCachePolicy(model, '2027-01-12').writeMultiplier, 1.25);
});

test('a session that outgrows the context has no price', () => {
  const result = calculateSession({ ...referenceSession, growthTokens: 100_000, date: TODAY });
  assert.equal(result.cost, null);
  assert.equal(result.problem.kind, 'context');
});

test('subagents add their own sessions', () => {
  const { run } = estimateAgentRun({ ...referenceSession, subagents: 2, subagentCalls: 50 }, TODAY);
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

test('the workspace is published without its documents, trackers, ads or connections', async () => {
  assert.equal(isPublicPath('tools/ai-cost-lab'), true);
  assert.equal(isPublicPath('tools/ai-cost-lab/PROTOTYPE.md'), false);
  const directory = new URL('../tools/ai-cost-lab/', import.meta.url);
  const page = await readFile(new URL('index.html', directory), 'utf8');
  assert.match(page, /<meta name="robots" content="index, follow">/);
  assert.match(page, /default-src 'none'; script-src 'self';/);
  assert.match(page, /connect-src 'none'/);
  assert.match(page, /<meta name="referrer" content="no-referrer">/);
  const executableScripts = [...page.matchAll(/<script(?![^>]*ld\+json)[^>]*>/g)].map(([tag]) => tag);
  assert.deepEqual(executableScripts, ['<script type="module" src="/tools/ai-cost-lab/app.js">']);
  assert.doesNotMatch(page, /site-nav-v2|site-footer-v2|analytics\.js|_vercel|googleapis|gstatic|prototype/i);
  assert.equal(isPublicPath('.github'), false);
  const scripts = (await readdir(directory)).filter((name) => name.endsWith('.js'));
  for (const name of scripts) {
    const source = await readFile(new URL(name, directory), 'utf8');
    assert.doesNotMatch(source, /fetch\(|XMLHttpRequest|sendBeacon|analytics\.js|adsbygoogle|history\.(push|replace)State|location\./, name);
  }
});

test('the tool and its article are registered across the site', async () => {
  const read = (file) => readFile(new URL(`../${file}`, import.meta.url), 'utf8');
  for (const file of ['index.html', 'sitemap.xml', 'llms.txt', 'components/site-footer-v2.js', 'tools/toolSList/tools.html', 'tools/toolSList/validate-catalog.js',
    'tools/ai-selector/index.html', 'tools/ai-dev-radar/index.html', 'tools/ai-status/index.html', 'tools/promptPilot/index.html', 'usecase-ai-cost-lab.html']) {
    assert.match(await read(file), /tools\/ai-cost-lab/, file);
  }
  const catalog = JSON.parse(await read('tools/toolSList/tools.json'));
  assert.equal(catalog.filter(({ id }) => id === 'ai-cost-lab').length, 1);
  assert.ok((await read('tools/toolSList/tools.html')).includes(`lists ${catalog.length} developer tools`));
  const homepage = await read('index.html');
  const card = homepage.slice(homepage.indexOf('<!-- LiDa AI Cost Lab -->'), homepage.indexOf('<!-- MCP Blueprint Generator -->'));
  assert.match(card, /href="\/tools\/ai-cost-lab"/);
  assert.doesNotMatch(card, /tool-usage/);
});

test('the article uses page analytics, and its figures match the engine', async () => {
  const article = await readFile(new URL('../usecase-ai-cost-lab.html', import.meta.url), 'utf8');
  assert.match(article, /<script src="\/analytics\.js" defer><\/script>/);
  const calculate = (calls, isCached) => calculateSession({ modelId: 'claude-sonnet-5-6', startTokens: 20_000, growthTokens: 2_000, outputTokens: 500, calls, cacheMissEvery: 0, isCached, date: '2027-01-02', customPrices: {} }).cost;
  for (const calls of [50, 100]) {
    const [cached, uncached] = [true, false].map((isCached) => calculate(calls, isCached).toFixed(2));
    assert.ok(article.includes(`<th scope="row">${calls} calls</th><td class="number">$${cached}</td><td class="number">$${uncached}</td>`), `${calls} calls`);
  }
  const claimed = updateSubscription(sample, 'claude', { creditClaimed: true });
  const today = calculateStack(sample).monthly;
  assert.deepEqual([today, calculateStack(claimed).monthly, calculateStack(removeSource(claimed, 'claude')).monthly], [210, 130, 110]);
  assert.ok(article.includes(`$${(today + 20 * calculate(50, true)).toFixed(2)}`));
});
