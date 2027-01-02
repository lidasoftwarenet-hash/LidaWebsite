import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import { createInventory, createReport as createPriceReport, evaluatePage, hasAmount, listMissingPrices } from '../scripts/check-ai-cost-lab-prices.mjs';
import { addSnapshot, compareSnapshots, createSnapshot, MAXIMUM_SNAPSHOTS } from '../tools/ai-cost-lab/checkup.js';
import { applyScenario, availableModels, calculateBreakEvenSessions, calculatePlanOffer, calculateSession, calculateStack, calculateTokenCost, estimateAgentRun, estimateTokenCost, findAssignment } from '../tools/ai-cost-lab/cost-engine.js';
import { findBenefits } from '../tools/ai-cost-lab/findings.js';
import { optimizerLab } from '../tools/ai-cost-lab/lab-optimizer.js';
import { optimizeStack } from '../tools/ai-cost-lab/optimizer.js';
import { CATALOG_VERIFIED, findPlan, findPriceAge, PRODUCTS } from '../tools/ai-cost-lab/plans.js';
import { simulatePull } from '../tools/ai-cost-lab/plug-simulator.js';
import { calculateRoi, findRoiExpenses } from '../tools/ai-cost-lab/roi.js';
import { evaluateScenario } from '../tools/ai-cost-lab/scenarios.js';
import { addCustomTool, addScenario, addScenarioWith, addSubscription, changeBackup, changeLock, changeNeed, changeWorkflowStage, createSampleState, createState, duplicateScenario, MAXIMUM_CUSTOM_TOOLS, MAXIMUM_SCENARIOS,
  removeSource, sanitizeState, saveSnapshot, startPull, updatePull, updateSubscription } from '../tools/ai-cost-lab/state.js';
import { calculateTeam, createTeam, createTeamEntry, resizeTeam, splitTeamUsage } from '../tools/ai-cost-lab/team.js';
import { TEAM_PLANS } from '../tools/ai-cost-lab/team-plans.js';
import { createExport, MAXIMUM_FILE_BYTES, readExport } from '../tools/ai-cost-lab/transfer.js';
import { applyWorkflowSpending, calculateWorkflow } from '../tools/ai-cost-lab/workflow.js';

const TODAY = '2027-01-02';
const LATER_THAN_STALE = '2027-06-01';
const sample = createSampleState(createState());
const { session, token } = createState();

function assertClose(actual, expected, tolerance = 1e-9) {
  assert.ok(Math.abs(actual - expected) < tolerance, `${actual} is not ${expected}`);
}

const withOptimizer = (changes, state = sample) => ({ ...state, optimizer: { ...state.optimizer, ...changes } });
const findStrategy = ({ alternatives }, strategyId) => alternatives.find(({ strategyIds }) => strategyIds.includes(strategyId));
const withPlan = (planId, changes) => ({ ...createTeam(), plans: [{ ...createTeamEntry(planId, 0), ...changes }] });

test('the optimizer does not promise that a stack with a missing price fits the budget', () => {
  const unpriced = updateSubscription(addSubscription(sample, 'kiro'), 'kiro', { planId: 'kiro-other' });
  const show = (state) => optimizerLab(state, new Map(), {}, TODAY).text;
  assert.match(show({ ...unpriced, budget: 215 }), /cannot confirm that these options fit your budget/);
  assert.match(show({ ...unpriced, budget: 100 }), /costs at least \$190 a month/);
  assert.doesNotMatch(show({ ...sample, budget: 215 }), /cannot confirm/);
  assert.doesNotMatch(show({ ...sample, budget: 100 }), /at least/);
});

test('a request separates cache reads, cache writes and thinking tokens', () => {
  const { result } = estimateTokenCost({ ...token, inputTokens: 20_000, cachedTokens: 12_000, writtenTokens: 5_000, outputTokens: 1_000, reasoningTokens: 3_000 }, TODAY);
  assertClose(result.perRequest, 0.0597);
  assertClose(result.total, 5.97);
  const tooMany = estimateTokenCost({ ...token, inputTokens: 10_000, cachedTokens: 6_000, writtenTokens: 5_000 }, TODAY);
  assert.equal(tooMany.problem.kind, 'cachedTokens');
  assert.ok(tooMany.result.total > 0);
});

test('thinking tokens count towards the output limit', () => {
  const model = availableModels.find(({ maxOutput, input }) => maxOutput && input !== null);
  const calculate = (reasoningTokens) => calculateTokenCost({ modelId: model.id, inputTokens: 10, cachedTokens: 0, outputTokens: model.maxOutput, reasoningTokens, requests: 1, date: TODAY });
  assert.equal(calculate(0).problem, null);
  assert.equal(calculate(1).problem.kind, 'context');
});

test('shortening a conversation restarts its context and its cache', () => {
  const trimmed = calculateSession({ ...session, trimAtTokens: 60_000, date: TODAY });
  assertClose(trimmed.cost, 0.8092);
  assert.equal(Math.max(...trimmed.callCosts.map(({ context }) => context)), 60_000);
  assert.equal(trimmed.callCosts[21].context, session.startTokens);
  assertClose(calculateSession({ ...session, trimAtTokens: 0, date: TODAY }).cost, 0.8782);
});

test('subagents can use their own model', () => {
  const withSubagents = { ...session, subagents: 3, subagentCalls: 20 };
  assertClose(estimateAgentRun(withSubagents, TODAY).run.cost, 1.8298);
  const cheaper = estimateAgentRun({ ...withSubagents, subagentModelId: 'claude-haiku-5-5' }, TODAY);
  assert.ok(cheaper.run.cost < 1.8298 && cheaper.run.cost > 0.8782);
  const unpriced = estimateAgentRun({ ...withSubagents, subagentModelId: 'llama-4-scout' }, TODAY);
  assert.deepEqual([unpriced.subagentProblem.kind, unpriced.subagentProblem.modelId], ['price', 'llama-4-scout']);
  assertClose(unpriced.run.cost, 0.8782);
});

test('a plan offer uses annual billing, discounts, charges and eligible credits', () => {
  const offer = { isAnnual: true, discountPercent: 10, extraCharges: 5, usesCredit: false };
  assertClose(calculatePlanOffer(findPlan('claude-pro'), offer, []).total, 20);
  const credited = calculatePlanOffer(findPlan('claude-max'), { isAnnual: false, discountPercent: 0, extraCharges: 0, usesCredit: true }, sample.apiSpending);
  assert.equal(credited.total, 20);
  assert.equal(calculateBreakEvenSessions(0, 1), 0);
  assert.equal(calculateBreakEvenSessions(20, 0), null);
});

test('a statement keeps gross and net totals apart', () => {
  const claimed = calculateStack(updateSubscription(sample, 'claude', { creditClaimed: true }));
  assert.deepEqual([claimed.gross, claimed.monthly], [210, 130]);
});

test('custom tools are checked, limited and counted only with what was entered', () => {
  const { state } = addCustomTool(createState(), 'My Editor');
  const [{ productId }] = state.subscriptions;
  assert.equal(calculateStack(state).isLowerBound, true);
  assert.equal(findAssignment(state, 'chat').sourceId, null);
  const filled = updateSubscription(state, productId, { priceOverride: 12, customStages: ['chat'] });
  assert.equal(calculateStack(filled).monthly, 12);
  assert.equal(findAssignment(filled, 'chat').sourceId, productId);
  assert.deepEqual(sanitizeState(structuredClone(filled)), filled);
  for (const name of ['', '<b>', 'my editor', 'Cursor', 'x'.repeat(25)]) assert.ok(addCustomTool(state, name).problem, name);
  const full = Array.from({ length: MAXIMUM_CUSTOM_TOOLS }, (_, index) => `Tool ${index}`).reduce((current, name) => addCustomTool(current, name).state, createState());
  assert.ok(addCustomTool(full, 'One more').problem);
});

test('a chosen backup is used before the general fallback', () => {
  const state = changeBackup(sample, 'agent', 'copilot');
  const pulled = updatePull(startPull(state, 'claude'), { response: 'switch', fallbackProductId: 'chatgpt' });
  const stages = new Map(simulatePull(pulled, pulled.pull, TODAY).stages.map((stage) => [stage.stageId, stage.sourceId]));
  assert.deepEqual([stages.get('agent'), stages.get('chat')], ['copilot', 'chatgpt']);
  assert.deepEqual(removeSource(state, 'copilot').backups, {});
});

test('Google Cloud credits are information and never a saving', () => {
  const benefit = findBenefits(updateSubscription(addSubscription(createState(), 'google'), 'google', { planId: 'google-pro' })).find(({ id }) => id === 'cloud:google');
  assert.deepEqual([benefit.status, benefit.saving], ['information', null]);
  assert.ok(benefit.title.includes('$10'));
});

test('the optimizer matches an exhaustive check of the sample', () => {
  const result = optimizeStack(sample, TODAY);
  assert.equal(findStrategy(result, 'economy').costs.monthly, 190);
  assert.equal(findStrategy(result, 'economy').saving, 20);
  for (const { costs, lostStageIds } of result.alternatives) {
    assert.ok(costs.monthly <= sample.budget);
    assert.deepEqual(lostStageIds, []);
  }
  const resilient = findStrategy(result, 'resilient');
  assert.ok(resilient.backedUpIds.length >= findStrategy(result, 'balanced').backedUpIds.length);
  assert.ok(findStrategy(result, 'balanced').backedUpIds.includes('agent'));
});

test('the optimizer keeps locked, employer-paid, unpriced and daily tools', () => {
  const economyOf = (state) => findStrategy(optimizeStack(state, TODAY), 'economy');
  assert.ok(!('chatgpt' in economyOf(changeLock(sample, 'chatgpt', true)).planChanges));
  assert.ok(!('chatgpt' in economyOf(updateSubscription(sample, 'chatgpt', { payer: 'employer' })).planChanges));
  const unpriced = economyOf(updateSubscription(sample, 'chatgpt', { planId: 'chatgpt-other' }));
  assert.ok(!('chatgpt' in unpriced.planChanges) && unpriced.costs.isLowerBound);
  assert.ok(!('claude' in economyOf(sample).planChanges));
  assert.ok('claude' in economyOf(withOptimizer({ keepsDailyPlans: false })).planChanges);
});

test('the optimizer explains why nothing fits', () => {
  const findBlocker = (state, date = TODAY) => optimizeStack(state, date).blockers[0];
  assert.equal(findBlocker({ ...sample, budget: 50 }), 'budget');
  const everythingUnneeded = ['completion', 'chat', 'agent', 'review', 'automation'].reduce((state, stageId) => changeNeed(state, stageId, false), sample);
  assert.equal(findBlocker(everythingUnneeded), 'work');
  const editorOnly = { ...addSubscription(createState(), 'zed') };
  assert.equal(findBlocker(withOptimizer({ allowsNewTools: false }, editorOnly)), 'coverage');
  assert.equal(findBlocker(editorOnly, LATER_THAN_STALE), 'coverage');
  const single = { ...addSubscription(createState(), 'copilot'), unneededStages: ['automation'], essentials: ['agent'] };
  assert.equal(findBlocker(withOptimizer({ allowsNewTools: false, needsBackup: true }, single)), 'backup');
});

test('a plan and an API from the same company are not a backup', () => {
  const state = { ...addSubscription(createState(), 'claude'), unneededStages: ['completion', 'chat', 'agent', 'review'], apiSpending: [{ provider: 'Anthropic', amount: 10, channel: 'direct' }], essentials: ['automation'] };
  const result = optimizeStack(withOptimizer({ allowsNewTools: false }, state), TODAY);
  assert.deepEqual(findStrategy(result, 'economy').backedUpIds, []);
  assert.equal(result.hasBalanced, false);
});

test('an alternative becomes a scenario with the same cost and leaves the stack alone', () => {
  const before = structuredClone(sample);
  for (const { planChanges, addedPlans, costs } of optimizeStack(sample, TODAY).alternatives) {
    const state = addScenarioWith(sample, { name: 'Alternative', planChanges, addedPlans });
    assertClose(calculateStack(applyScenario(state, state.scenarios[0])).monthly, costs.monthly);
  }
  assert.deepEqual(sample, before);
});

test('scenarios can be added up to a limit and copied independently', () => {
  const first = addScenario(sample, 'dropLargest');
  const copied = duplicateScenario(first, 1);
  assert.deepEqual(copied.scenarios.map(({ id, name }) => [id, name]), [[1, 'Scenario 1'], [2, 'Scenario 1 copy']]);
  assert.deepEqual(copied.scenarios[1].planChanges, first.scenarios[0].planChanges);
  const full = Array.from({ length: MAXIMUM_SCENARIOS + 3 }).reduce((state) => addScenario(state), sample);
  assert.equal(full.scenarios.length, MAXIMUM_SCENARIOS);
});

test('an unavailable tool stops work and keeps the bill', () => {
  const state = addScenarioWith(sample, { unavailableId: 'copilot' });
  const result = evaluateScenario(state, state.scenarios[0], TODAY);
  assert.equal(result.difference, 0);
  assert.deepEqual(result.lostStageIds, ['completion']);
});

test('model, session and team changes stay outside the bill', () => {
  const state = addScenarioWith({ ...sample, team: withPlan('copilot-business', { seats: { seat: 5 } }) }, { session: { modelId: null, isCached: false, calls: null, sessionsPerMonth: 50 }, developers: 7 });
  const result = evaluateScenario(state, state.scenarios[0], TODAY);
  const findWork = (workId) => result.work.find(({ id }) => id === workId);
  assert.equal(result.difference, 0);
  assertClose(findWork('session').today, 87.82);
  assertClose(findWork('session').later, 7.15 * 50);
  assert.deepEqual([findWork('team').today, findWork('team').later], [95, 133]);
});

test('workflow steps follow the patch bay and never mix plan work into the API total', () => {
  const workflow = calculateWorkflow(sample, TODAY);
  assert.deepEqual(workflow.apiRows.map(({ id }) => id), ['automation']);
  const moved = calculateWorkflow(changeWorkflowStage(sample, 'agent', { runsOn: 'api' }), TODAY);
  assertClose(moved.rows.find(({ id }) => id === 'agent').monthly, 0.8782 * 20);
  assertClose(moved.apiMonthly - workflow.apiMonthly, 0.8782 * 20);
  assertClose(moved.apiMonthly + moved.planEquivalent, workflow.apiMonthly + workflow.planEquivalent);
  const routed = calculateWorkflow(sample, TODAY, { routeModelId: 'claude-haiku-5-5', routedStages: ['automation', 'agent'] });
  assert.ok(routed.apiMonthly < workflow.apiMonthly);
  assertClose(routed.planEquivalent, workflow.planEquivalent);
  const unpriced = calculateWorkflow(changeWorkflowStage(sample, 'automation', { modelId: 'llama-4-scout' }), TODAY);
  assert.equal(unpriced.isLowerBound, true);
  assert.equal(unpriced.apiRows[0].monthly, null);
});

test('a workflow estimate replaces the entered API bill instead of adding to it', () => {
  const state = applyWorkflowSpending(sample, calculateWorkflow(sample, TODAY));
  assert.deepEqual(state.apiSpending, [{ provider: 'Anthropic', amount: 3.03, channel: 'direct' }]);
});

test('return calculations match the reference, including a loss', () => {
  const values = { tasks: 40, savedMinutes: 30, reviewMinutes: 8, correctionMinutes: 5, hourlyValue: 50 };
  const gain = calculateRoi(values, 210, 21);
  assertClose(gain.netHours, 34 / 3);
  assertClose(gain.netResult, 1070 / 3);
  assertClose(gain.returnPercent, 169.84126984126985);
  assertClose(gain.breakEvenMinutesPerTask, 19.3);
  assertClose(gain.costPerHour, 18.529411764705884);
  assert.equal(gain.costPerTask, 5.25);
  const loss = calculateRoi({ ...values, savedMinutes: 5 }, 210, 21);
  assertClose(loss.netHours, -16 / 3);
  assertClose(loss.netResult, -1430 / 3);
  assert.equal(loss.costPerHour, null);
  assert.ok(loss.returnPercent < -100);
  const nothing = calculateRoi({ ...values, tasks: 0, hourlyValue: 0 }, 0, 21);
  assert.deepEqual([nothing.costPerTask, nothing.returnPercent, nothing.breakEvenHours, nothing.breakEvenMinutesPerTask], [null, null, null, null]);
});

test('return expenses use the stack after credits unless they are entered', () => {
  const claimed = updateSubscription(sample, 'claude', { creditClaimed: true });
  assert.deepEqual(findRoiExpenses(claimed), { subscriptions: 130, api: 0, isLowerBound: false });
  assert.deepEqual(findRoiExpenses({ ...claimed, roi: { ...claimed.roi, apiCost: 15 } }), { subscriptions: 130, api: 15, isLowerBound: false });
});

test('R9 and R10: team seats, pooled credits and minimums', () => {
  const claudeTeam = withPlan('claude-team', { seats: { standard: 3, premium: 2 } });
  const result = calculateTeam({ ...claudeTeam, apiSpending: { Anthropic: 300, OpenAI: 90, other: 0 }, claimedCredits: ['claude-team'] });
  assert.equal(result.seatCost, 325);
  assert.equal(result.credits[0].amount, 260);
  assert.equal(result.monthly, 325 + 390 - 260);
  const enterprise = calculateTeam(withPlan('claude-enterprise', { seats: { seat: 5 } }));
  assert.deepEqual([enterprise.seatCost, enterprise.plans[0].billedSeats, enterprise.plans[0].unusedSeats, enterprise.perDeveloper], [400, 20, 15, 80]);
});

test('team credits stop at the cap and wait for a claim', () => {
  const team = { ...withPlan('claude-team', { seats: { standard: 0, premium: 9 } }), apiSpending: { Anthropic: 2_000, OpenAI: 0, other: 0 } };
  assert.equal(calculateTeam(team).credits[0].amount, 500);
  assert.equal(calculateTeam(team).creditSaving, 0);
  assert.equal(calculateTeam({ ...team, claimedCredits: ['claude-team'] }).creditSaving, 500);
});

test('team plans respect flat prices, limits and missing seat prices', () => {
  assert.equal(calculateTeam(withPlan('devin-teams', { seats: { member: 40 } })).seatCost, 80);
  assert.equal(calculateTeam(withPlan('devin-teams', { seats: { member: 101 } })).isLowerBound, true);
  const premium = { billing: 'monthly', seats: { standard: 1, premium: 2 } };
  assert.equal(calculateTeam(withPlan('chatgpt-business', premium)).isLowerBound, true);
  assert.equal(calculateTeam(withPlan('chatgpt-business', { ...premium, seatPrices: { premium: 100 } })).monthly, 225);
  assert.equal(calculateTeam(withPlan('claude-team', { seats: { standard: 1, premium: 0 } })).seatCost, 50);
});

test('resizing a team changes the first seat type and never goes below zero', () => {
  const team = { ...withPlan('claude-team', { seats: { standard: 1, premium: 4 } }), developers: 5 };
  assert.deepEqual(resizeTeam(team, 7).plans[0].seats, { standard: 3, premium: 4 });
  assert.deepEqual(resizeTeam(team, 3).plans[0].seats, { standard: 0, premium: 3 });
  assert.deepEqual(splitTeamUsage({ developers: 5, heavyDevelopers: 1, heavySharePercent: 50 }, 400), { heavyCount: 1, otherCount: 4, perHeavy: 200, perOther: 50 });
  assert.equal(splitTeamUsage({ developers: 2, heavyDevelopers: 9, heavySharePercent: 10 }, 100).perHeavy, 50);
});

test('team plans are complete', () => {
  for (const plan of TEAM_PLANS) {
    assert.match(plan.sourceUrl, /^https:\/\//);
    assert.ok(PRODUCTS.some(({ id }) => id === plan.productId), plan.id);
    for (const { monthlyPrice, annualPrice } of plan.seats) assert.ok(monthlyPrice === null || annualPrice === null || annualPrice < monthlyPrice, plan.id);
  }
});

test('checkups keep one entry a month and report what changed', () => {
  const january = createSnapshot(sample, '2027-01-02');
  const changedState = updateSubscription(removeSource(sample, 'chatgpt'), 'copilot', { frequency: 'rarely' });
  const february = createSnapshot(changedState, '2027-02-03');
  const repriced = { ...february, tools: february.tools.map((tool) => (tool.productId === 'copilot' ? { ...tool, listPrice: 12 } : tool)) };
  const result = compareSnapshots(january, repriced);
  assert.equal(result.difference, -20);
  assert.deepEqual(result.removed.map(({ productId }) => productId), ['chatgpt']);
  assert.deepEqual(result.usageChanges.map(({ tool }) => tool.productId), ['copilot']);
  assert.deepEqual(result.priceChanges.map(({ before, tool }) => [before.listPrice, tool.listPrice]), [[10, 12]]);
  assert.equal(addSnapshot([january], { ...january, monthly: 1 }).length, 1);
  const many = Array.from({ length: 30 }, (_, index) => ({ ...january, month: `${2025 + Math.floor(index / 12)}-${String((index % 12) + 1).padStart(2, '0')}` }));
  const kept = many.reduce(addSnapshot, []);
  assert.deepEqual([kept.length, kept.at(-1).month], [MAXIMUM_SNAPSHOTS, '2027-06']);
});

test('an export restores everything, and unusable files are refused', () => {
  const state = saveSnapshot(addScenario(addCustomTool(sample, 'My Editor').state, 'doubleApi'), createSnapshot(sample, TODAY));
  const full = { ...state, team: withPlan('chatgpt-business', { seats: { standard: 2, premium: 1 }, seatPrices: { premium: 90 } }), roi: { ...state.roi, tasks: 3, hourlyValue: 20 } };
  const text = createExport(full, TODAY);
  const restored = readExport(text);
  assert.deepEqual([restored.state, restored.problem, restored.isComplete, restored.exportedOn], [full, null, true, TODAY]);
  const change = (changes) => JSON.stringify({ ...JSON.parse(text), ...changes });
  for (const unusable of ['{', '[]', 'null', '{}', change({ format: 'other' }), change({ schemaVersion: 2 }), change({ state: null }), 'x'.repeat(MAXIMUM_FILE_BYTES + 1)]) {
    const { state: rejected, problem } = readExport(unusable);
    assert.ok(problem && rejected === null, unusable.slice(0, 20));
  }
});

test('hostile files lose every unknown or invalid value', () => {
  const hostile = readExport(JSON.stringify({ format: 'lida-ai-cost-lab', schemaVersion: 1, state: {
    schemaVersion: 1, extra: 1, lockedTools: ['claude', {}], backups: { agent: 'nobody', wrong: 'claude' }, comparedModelIds: ['x', null], workingDays: 900,
    scenarios: [{ name: {}, addedPlans: { claude: 'zed-pro', constructor: 'x' }, session: { calls: -1, isCached: 'yes' }, unavailableId: 'claude' }], optimizer: { needsBackup: 'yes' },
    workflow: { stages: { agent: { runsOn: '__proto__', tasks: -4, size: 'huge' } }, routedStages: ['agent', 'nope'] }, roi: { tasks: 1.5, savedMinutes: 'a' },
    team: { developers: 0, plans: [{ planId: 'claude-team', billing: 'weekly', seats: { standard: -1 } }, { planId: 'none' }] },
    snapshots: [{ month: '2027-13', monthly: 1 }, { month: '2027-01', takenOn: '<img>', monthly: 5 }] } })).state;
  const defaults = createState();
  assert.deepEqual([hostile.extra, hostile.lockedTools, hostile.backups, hostile.comparedModelIds, hostile.workingDays], [undefined, [], {}, [], 21]);
  const [scenario] = hostile.scenarios;
  assert.deepEqual([scenario.name, scenario.addedPlans, scenario.session.calls, scenario.session.isCached, scenario.unavailableId], ['Scenario 1', {}, null, null, null]);
  assert.deepEqual([hostile.optimizer, hostile.workflow.stages, hostile.workflow.routedStages, hostile.roi], [defaults.optimizer, defaults.workflow.stages, ['agent'], defaults.roi]);
  assert.deepEqual([hostile.team.developers, hostile.team.plans, hostile.snapshots], [5, [{ planId: 'claude-team', seatPrices: {}, billing: 'monthly', seats: { standard: 0, premium: 0 } }], []]);
});

test('a state saved by an earlier prototype opens with the new defaults', () => {
  const { backups, lockedTools, workingDays, comparedModelIds, offer, optimizer, workflow, roi, team, snapshots, ...earlier } = structuredClone(sample);
  for (const subscription of earlier.subscriptions) delete subscription.customStages;
  for (const field of ['trimAtTokens', 'subagentModelId']) delete earlier.session[field];
  for (const field of ['writtenTokens', 'reasoningTokens']) delete earlier.token[field];
  assert.deepEqual(sanitizeState(earlier), sample);
});

test('every model gives a cost or a stated reason in every lab', () => {
  for (const { id, input, output } of availableModels) {
    const agent = estimateAgentRun({ ...session, modelId: id, subagents: 1 }, TODAY);
    const request = estimateTokenCost({ ...token, modelId: id, cachedTokens: 1_000, writtenTokens: 1_000 }, TODAY);
    const step = calculateWorkflow(changeWorkflowStage(sample, 'automation', { modelId: id }), TODAY).apiRows[0];
    const isPriced = input !== null && output !== null;
    for (const [amount, reason] of [[agent.run.cost, agent.run.problem], [request.result.total, request.problem], [step.monthly, step.gap]]) {
      if (amount === null) assert.ok(reason, id);
      else assert.ok(Number.isFinite(amount) && (amount > 0) === isPriced, id);
    }
  }
});

test('price age turns from fresh to aging to stale', () => {
  assert.deepEqual(['2027-02-16', '2027-02-17', '2027-04-02', '2027-04-03'].map((date) => findPriceAge(CATALOG_VERIFIED, date)), ['fresh', 'aging', 'aging', 'stale']);
});

test('the price check names affected entries and never confuses outcomes', () => {
  const source = { url: 'https://example.com/pricing', entries: [{ entry: 'Tool Pro', amounts: [20] }] };
  const readable = `<p>${'Plan details. '.repeat(60)}</p>`;
  const evaluate = (status, page, finalUrl = source.url) => evaluatePage(source, { status, finalUrl, page });
  assert.equal(evaluate(200, `${readable}<b>$20</b>`).result, 'found');
  assert.deepEqual(evaluate(200, `${readable}$200 $20.50`), { result: 'review', affected: ['Tool Pro ($20)'] });
  assert.equal(evaluate(200, `${readable}$20`, 'https://example.com/new').result, 'moved');
  assert.equal(evaluate(200, '<script>$20</script>').result, 'unreadable');
  assert.deepEqual([evaluate(403, '').result, evaluate(429, '').result, evaluate(404, '').result, evaluate(500, '').result], ['refused', 'refused', 'missing', 'failed']);
  assert.ok(hasAmount('now $1,000 a year', 1000) && hasAmount('$2.50', 2.5) && !hasAmount('$250', 25));
});

test('the price inventory covers every priced plan and lists missing prices', () => {
  const names = createInventory(TODAY).flatMap(({ entries }) => entries.map(({ entry }) => entry));
  for (const { name, plans } of PRODUCTS) for (const plan of plans.filter(({ monthlyPrice }) => monthlyPrice > 0)) assert.ok(names.includes(`${name} ${plan.name}`));
  assert.ok(listMissingPrices().includes('ChatGPT Business Premium seat'));
  assert.match(createPriceReport(LATER_THAN_STALE, createInventory(LATER_THAN_STALE), null), /Out of date/);
});

test('the price check workflow runs only by hand and cannot write', async () => {
  const workflow = await readFile(new URL('../.github/workflows/ai-cost-lab-price-check.yml', import.meta.url), 'utf8');
  assert.match(workflow, /workflow_dispatch/);
  assert.match(workflow, /contents: read/);
  assert.doesNotMatch(workflow, /schedule|cron|push:|pull_request|write|git commit|secrets\./);
});
