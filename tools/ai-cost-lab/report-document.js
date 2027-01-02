import { stackedBar } from './charts.js';
import { MONTHS_PER_YEAR } from './cost-engine.js';
import { html } from './dom.js';
import { formatDate, formatEstimate, formatList, formatMoney, formatNumber, formatTotal } from './format.js';
import { icon } from './icons.js';
import { findSourceName, findToolColor, isApiSource } from './marks.js';
import { STRATEGIES } from './optimizer.js';
import { nameSubscription } from './plans.js';
import { EVENTS } from './plug-simulator.js';
import { findStageName, listApis, listPotentialSavings, listSources, listSubscriptions } from './report-data.js';
import { stackDiagram, totalsChart } from './report-figures.js';
import { describeScenario, nameScenario } from './scenarios.js';
import { createScenario, FREQUENCIES } from './state.js';
import { SITE_ADDRESS } from './report-pages.js';

const UNCHANGED_LIMIT = 0.005;
const TOP_OVERLAPS = 3;
const BILLING = { monthly: 'Monthly', annual: 'Yearly', usage: 'By usage' };
const BASIS = { documented: 'List price', entered: 'Entered by you', unknown: 'Price missing', claimed: 'Claimed by you' };
const SUPPORT = { idle: 'No tool connected', active: 'Documented', uncertain: 'Not confirmed' };
const AGENT_PARTS = { read: 'Cached input', written: 'Cache writes or new input', fresh: 'Input without cache', output: 'Output' };
const TOKEN_PARTS = { input: 'Input', cached: 'Cached input', written: 'Cache writes', output: 'Output', reasoning: 'Thinking' };
const OUTCOMES = { active: 'Keeps working', uncertain: 'Not confirmed', idle: 'No tool', paused: 'Waits', uncovered: 'Without a tool', moved: 'Moves', paid: 'Continues, paid', upgraded: 'Continues' };

const block = (content, keepsNext = false) => ({ kind: 'block', content, keepsNext });
const heading = (title, basis) => block(html`<h2>${title}</h2>${basis ? html`<p class="basis">${basis}</p>` : null}`, true);
const subheading = (title) => block(html`<h3>${title}</h3>`, true);
const paragraph = (text) => block(html`<p>${text}</p>`);
const note = (text) => block(html`<p class="basis">${text}</p>`);
const table = (columns, rows) => ({ kind: 'table', columns, rows: rows.map((row) => (Array.isArray(row) ? { cells: row } : row)) });
const total = (cells) => ({ cells, isTotal: true });
const column = (label, width, isAmount = false) => ({ label, width, isAmount });
const amount = (label, width) => column(label, width, true);

const isUnchanged = (difference) => Math.abs(difference) < UNCHANGED_LIMIT;
const showAmount = (value) => (value === null ? 'Unknown' : formatMoney(value));
const showYear = (value) => showAmount(value === null ? null : value * MONTHS_PER_YEAR);
const showDifference = (difference) => (isUnchanged(difference) ? 'Same' : `${formatMoney(Math.abs(difference))} ${difference > 0 ? 'more' : 'less'}`);
const showCosts = ({ monthly, isLowerBound }, months = 1) => formatTotal(monthly * months, isLowerBound);
const nameStages = (stageIds) => (stageIds.length > 0 ? formatList(stageIds.map(findStageName)) : 'None');
const pluralize = (count, singular, plural) => `${formatNumber(count)} ${count === 1 ? singular : plural}`;
const formatMonth = (month) => new Date(`${month}-01T00:00:00Z`).toLocaleDateString('en-GB', { month: 'long', year: 'numeric', timeZone: 'UTC' });
const figure = ({ label, value, detail, tone = '' }) => html`<div data-tone-text="${tone}"><dt>${label}</dt><dd><strong>${value}</strong><span>${detail}</span></dd></div>`;

export function createDefaultTitle({ isSample }) {
  return isSample ? 'Demonstration AI cost report' : 'AI development cost report';
}

export function createReportBlocks(data, { title, sectionIds }) {
  const sections = sectionIds.filter((id) => SECTION_BLOCKS[id]).flatMap((id) => SECTION_BLOCKS[id](data, sectionIds));
  return [cover(data, title), ...(data.hasStack ? summary(data, sectionIds) : []), ...sections];
}

function cover({ date, isSample, versions }, title) {
  return block(html`<header class="report-cover"><p class="report-brand"><span class="brand-symbol">${icon('plug')}</span><span>LiDa AI Cost Lab</span></p>
    <h1>${title}</h1><p>Created on ${formatDate(date)}. US dollars before tax. Plan prices checked on ${formatDate(versions.plans)}, model prices on ${formatDate(versions.models)}.</p>
    ${isSample ? html`<p class="report-sample"><strong>Demonstration report.</strong> These numbers come from the sample stack. They do not describe anyone's real spending.</p>` : null}</header>`);
}

function summary(data, sectionIds) {
  const { stack, annual, creditTotal, coverage, state: { budget } } = data;
  const savings = listPotentialSavings(data, sectionIds);
  const claimable = data.benefits.reduce((sum, { saving }) => sum + (saving ?? 0), 0);
  const covered = coverage.filter(({ sourceId }) => sourceId).length;
  const figures = [
    { label: 'You pay a month', value: showCosts(stack), detail: budget === null ? 'After claimed credits' : stack.monthly > budget ? `${formatMoney(stack.monthly - budget)} over budget` : stack.isLowerBound ? 'Budget cannot be checked yet' : `${formatMoney(budget - stack.monthly)} under budget` },
    { label: 'Over 12 months', value: formatTotal(annual, stack.isLowerBound), detail: 'If nothing changes' },
    { label: 'Before credits', value: formatTotal(stack.gross, stack.isLowerBound), detail: 'Gross cost a month' },
    { label: 'Credits applied', value: formatMoney(creditTotal), detail: 'Claimed by you, a month' },
    ...(sectionIds.includes('benefits') && claimable > 0 ? [{ label: 'Credits you could claim', value: formatMoney(claimable), detail: 'Not in the total', tone: 'good' }] : []),
    ...(sectionIds.includes('workflow') ? [{ label: 'Needed work covered', value: `${covered} of ${coverage.length}`, detail: covered === coverage.length ? 'Each has a tool' : 'Some work has no tool' }] : []),
  ];
  const actions = listActions(data, sectionIds);
  return [
    heading('Summary'), paragraph(describeStack(data)), block(html`<dl class="report-figures">${figures.map(figure)}</dl>`),
    ...(savings.length > 0 ? [subheading('Potential savings'), table([column('Option', 34), column('What it means', 42), amount('Less a month', 24)], savings.map(({ name, detail, saving }) => [name, detail, formatMoney(saving)])),
      note('These options overlap, so do not add them together. None of them is included in your totals.')] : []),
    ...(actions.length > 0 ? [subheading('What to look at next'), ...actions.map((text) => block(html`<p class="report-action">${text}</p>`))] : []),
  ];
}

function describeStack(data) {
  const { stack, annual } = data;
  const counts = [[listSubscriptions(data).length, 'subscription', 'subscriptions'], [listApis(data).length, 'API', 'APIs']].filter(([count]) => count > 0).map((parts) => pluralize(...parts));
  const largest = data.costs.filter(({ net }) => net > 0).sort((first, second) => second.net - first.net)[0];
  const employer = stack.employerMonthly > 0 ? ` Your employer pays another ${formatMoney(stack.employerMonthly)} a month.` : '';
  const start = stack.isLowerBound && stack.monthly === 0 ? `This stack has ${formatList(counts)}, but the prices are missing.`
    : `This stack has ${formatList(counts)}. You pay ${stack.isLowerBound ? 'at least ' : ''}${formatMoney(stack.monthly)} a month, or ${stack.isLowerBound ? 'at least ' : ''}${formatMoney(annual)} over 12 months at this rate.`;
  return `${start}${largest ? ` The largest cost is ${largest.label}, at ${formatMoney(largest.net)} a month.` : ''}${employer}`;
}

function listActions({ costs, benefits, optimizer, overlaps, coverage, state }, sectionIds) {
  const missing = costs.filter(({ net }) => net === null).map(({ label }) => label);
  const economy = optimizer?.alternatives.find(({ strategyIds, changes }) => strategyIds.includes('economy') && changes.length > 0);
  const exposed = coverage.filter(({ isEssential, alternativeNames }) => isEssential && alternativeNames.length === 0);
  return [
    ...(missing.length > 0 ? [`Enter the price of ${formatList(missing)}. Until then your total is a minimum.`] : []),
    ...(sectionIds.includes('benefits') ? benefits.filter(({ status }) => status === 'saving' || status === 'check').map(({ title, detail }) => `${title}. ${detail}`) : []),
    ...(sectionIds.includes('optimizer') && economy?.saving > UNCHANGED_LIMIT ? [`Check the Economy option. ${describeAlternative(state, economy)} It costs ${formatMoney(economy.saving)} less a month. Capacity and quality are not compared.`] : []),
    ...(sectionIds.includes('workflow') ? exposed.map(({ name }) => `${name} is essential to you, and no other tool you have documents it.`) : []),
    ...(sectionIds.includes('subscriptions') ? overlaps.filter(({ isRarelyUsed }) => isRarelyUsed).slice(0, TOP_OVERLAPS).map(({ name, saving }) => `You rarely use ${name}, and your other tools cover the same work. Without it you would pay ${formatMoney(saving)} less a month.`) : []),
  ];
}

const describeAlternative = (state, { planChanges, addedPlans }) => describeScenario(state, createScenario(0, { planChanges, addedPlans })).join(' ') || 'No change from today.';

function stackSection({ costs, coverage }) {
  const sources = costs.filter(({ type }) => type !== 'credit');
  return [heading('Your AI stack', 'The tools you have, and the work each one does.'), block(stackDiagram(sources, coverage)),
    table([column('Tool', 30), column('Provider', 22), column('How often you use it', 24), column('Paid by', 24)],
      sources.map(({ label, provider, frequency, channel, payer }) => [label, provider || 'Not known', frequency ? FREQUENCIES[frequency] : channel, payer === 'employer' ? 'Your employer' : 'You'])),
    note('How often you use a tool is your own answer, not a measurement.')];
}

function expensesSection({ costs, stack, annual, creditTotal }) {
  const charted = costs.filter(({ net }) => net > 0).sort((first, second) => second.net - first.net);
  const largest = Math.max(...charted.map(({ net }) => net));
  return [heading('Monthly and yearly expenses', 'Your current expenses, from list prices and the amounts you entered.'),
    ...(charted.length > 0 ? [block(html`<div class="report-bars">${charted.map(({ id, label, net }) => barRow(label, [{ amount: net, tool: findToolColor(id), isApi: isApiSource(id) }], net / largest, formatMoney(net)))}</div>`)] : []),
    table([column('Item', 34), column('Price from', 22), amount('A month', 22), amount('12 months', 22)], [
      ...costs.filter(({ type }) => type !== 'credit').map(({ label, kind, payer, amount: price }) => [`${label}${payer === 'employer' ? ', paid by your employer' : ''}`, BASIS[kind], showAmount(price), showYear(price)]),
      total(['Before credits', '', showCosts({ monthly: stack.gross, isLowerBound: stack.isLowerBound }), showCosts({ monthly: stack.gross, isLowerBound: stack.isLowerBound }, MONTHS_PER_YEAR)]),
      total(['Credits applied', '', formatMoney(-creditTotal), formatMoney(-creditTotal * MONTHS_PER_YEAR)]),
      total(['You pay', '', showCosts(stack), formatTotal(annual, stack.isLowerBound)])]),
    ...(stack.isLowerBound ? [note('A price is missing. It is not counted as zero, so every total marked with + is a minimum.')] : [])];
}

const barRow = (label, segments, scale, value) => html`<div class="report-bar"><span>${label}</span><div>${stackedBar(segments, Math.min(1, scale))}</div><strong>${value}</strong></div>`;

function subscriptionsSection(data) {
  return [heading('Subscriptions', 'Prices are spread over the month, also when you pay once a year.'),
    table([column('Plan', 26), column('Billing', 13), column('Price from', 26), amount('A month', 14), amount('You pay a month', 21)],
      listSubscriptions(data).map(({ label, billing, kind, gross, net, verified }) => [label, BILLING[billing], verified ? `List price, ${formatDate(verified)}` : BASIS[kind], showAmount(gross), showAmount(net)])),
    ...(data.overlaps.length > 0 ? [subheading('Plans that cover the same work'), ...data.overlaps.slice(0, TOP_OVERLAPS).map(({ name, coveredBy, saving }) =>
      paragraph(`${name}: ${formatList(coveredBy) || 'you said you do not need its work'}${coveredBy.length > 0 ? ' also document the needed work' : ''}. Without it you would pay ${formatMoney(saving)} less a month. Overlap can be a useful backup.`))] : [])];
}

function apiSection(data) {
  const credits = data.costs.filter(({ type }) => type === 'credit');
  return [heading('API expenses', 'The amounts you entered, not read from an account.'),
    table([column('API', 30), column('Used for', 30), amount('A month', 20), amount('12 months', 20)], [
      ...listApis(data).map(({ label, channel, gross }) => [label, channel, showAmount(gross), showYear(gross)]),
      ...credits.map(({ label, net }) => [label, 'Claimed credit', formatMoney(net), showYear(net)])])];
}

function benefitsSection({ benefits }) {
  const names = { applied: 'Applied', saving: 'Not claimed yet', check: 'Needs a check', information: 'Information' };
  return [heading('Included benefits and credits', 'Only credits you marked as claimed lower your total.'),
    table([column('Benefit', 34), column('State', 16), column('Conditions', 50)], benefits.map(({ title, status, terms }) => [title, names[status], terms]))];
}

function workflowSection({ coverage }) {
  return [heading('Workflow coverage', 'Support comes from official pages. It says nothing about quality or capacity.'),
    table([column('Work', 24), column('Tool', 20), column('Support', 20), column('Backup', 36)], coverage.map(({ name, isEssential, sourceName, status, backupName, alternativeNames }) =>
      [`${name}${isEssential ? ' (essential)' : ''}`, sourceName ?? 'None', SUPPORT[status], backupName ? `${backupName}, chosen by you` : alternativeNames.length > 0 ? `Possible: ${formatList(alternativeNames)}` : 'None']))];
}

function simulationsSection({ losses, simulation, stack, state }) {
  const showBill = ({ after, isDifferenceKnown, difference }) => `${showCosts(after)}${isDifferenceKnown && !isUnchanged(difference) ? `, ${showDifference(difference)}` : ''}`;
  const open = simulation ? [subheading(`${simulation.product.name} ${EVENTS[state.pull.event].headline}`),
    paragraph(`The simulation you have open. The bill goes from ${showCosts(simulation.before)} to ${showCosts(simulation.after)} a month${simulation.extraCost.kind === 'estimated' ? ', with estimated extra usage' : ''}.`),
    table([column('Work', 26), column('Result', 24), column('Why', 50)], simulation.stages.map(({ stageId, status, note: reason }) => [findStageName(stageId), OUTCOMES[status], reason]))] : [];
  return [heading('Pull the Plug simulations', `Hypothetical. What happens if one tool stops and you do nothing. Today you pay ${showCosts(stack)} a month.`),
    table([column('Tool', 18), column('Work that waits at its limit', 30), amount('Bill at the limit', 16), column('Work without a tool if cancelled', 20), amount('Bill if cancelled', 16)],
      losses.map(({ name, limit, cancelled }) => [name, nameStages(limit.stoppedIds), showBill(limit), nameStages(cancelled.stoppedIds), showBill(cancelled)])), ...open];
}

const listSegments = ({ lines }) => lines.filter(({ amount: price, payer }) => price > 0 && payer === 'me').map(({ id, amount: price }) => ({ amount: price, tool: findToolColor(id), isApi: isApiSource(id) }));

function comparisonBars(stack, options) {
  const entries = [{ name: 'Today', costs: stack }, ...options];
  const largest = Math.max(1, ...entries.map(({ costs }) => costs.monthly));
  return block(html`<div class="report-bars">${entries.map(({ name, costs }) => barRow(name, listSegments(costs), Math.max(0, costs.monthly) / largest, showCosts(costs)))}</div>`);
}

function optimizerSection({ optimizer, stack, state }) {
  const options = optimizer.alternatives.map((alternative) => ({ ...alternative, name: alternative.strategyIds.map((id) => STRATEGIES[id].name).join(' and ') }));
  const rules = [state.optimizer.allowsNewTools ? 'new tools allowed' : 'no new tools', state.optimizer.allowsFreePlans ? 'free plans allowed' : 'paid plans only', state.optimizer.keepsDailyPlans ? 'daily tools are not downgraded' : 'daily tools may be downgraded',
    state.budget === null ? 'no budget set' : `budget of ${formatMoney(state.budget)}`];
  return [heading('Budget Optimizer', 'Hypothetical. Combinations of plans that cover the work you need.'), comparisonBars(stack, options),
    table([column('Option', 18), column('Change', 34), amount('A month', 14), amount('Against today', 16), column('Work with a backup', 18)], [
      ['Today', 'None', showCosts(stack), 'Baseline', ''],
      ...options.map((option) => [option.name, describeAlternative(state, option), showCosts(option.costs), showDifference(-option.saving), nameStages(option.backedUpIds)])]),
    note(`Rules: ${rules.join(', ')}.${state.budget !== null && stack.isLowerBound ? ' A price is missing, so the budget could not be checked.' : ''} The cheapest option is not always the best one.`)];
}

function scenariosSection({ scenarios, stack, state }) {
  const named = scenarios.map((result) => ({ ...result, name: nameScenario(result.scenario) }));
  const work = named.flatMap(({ name, work: rows }) => rows.map(({ name: workName, today, later }) => [name, workName, showAmount(today), showAmount(later)]));
  return [heading('Scenarios', 'Hypothetical. Your stack before and after the changes you assumed.'), comparisonBars(stack, named),
    table([column('Scenario', 24), amount('A month', 17), amount('12 months', 17), amount('Against today, a year', 20), column('Work you lose', 22)], [
      ['Today', showCosts(stack), showCosts(stack, MONTHS_PER_YEAR), 'Baseline', 'None'],
      ...named.map(({ name, costs, isComparable, annualDifference, lostStageIds }) => [name, showCosts(costs), showCosts(costs, MONTHS_PER_YEAR), isComparable ? showDifference(annualDifference) : 'Unknown', nameStages(lostStageIds)])]),
    subheading('What each scenario assumes'), table([column('Scenario', 24), column('Assumptions', 76)], named.map(({ name, scenario }) => [name, describeScenario(state, scenario).join(' ') || 'No change from today.'])),
    ...(work.length > 0 ? [subheading('Estimates beside the bill'), table([column('Scenario', 24), column('Work', 32), amount('Today, a month', 22), amount('Then, a month', 22)], work)] : [])];
}

function labsSection({ session, token, workflow, state }) {
  return [heading('Agent, Token and Workflow Lab', 'Estimates at API rates. They are not part of your bill.'), ...(session.isComplete ? agentBlocks(session, state) : []),
    ...(token.result.total === null ? [] : tokenBlocks(token)), ...workflowBlocks(workflow)];
}

function agentBlocks({ settings, model, estimate, monthly }, { workingDays, customPrices }) {
  const { run, withoutCache, usesCache, cacheProblem } = estimate;
  const parts = Object.entries(run.main.parts).filter(([, cost]) => cost > 0).map(([part, cost]) => [AGENT_PARTS[part], formatNumber(run.main.tokens[part]), formatEstimate(cost)]);
  const listTotals = ({ main }) => main.callCosts.map(({ cumulativeCost }) => cumulativeCost);
  return [subheading(`One agent session on ${model.name}`),
    paragraph(`${pluralize(settings.calls, 'call', 'calls')}, starting at ${formatNumber(settings.startTokens)} tokens and growing by ${formatNumber(settings.growthTokens)} each call. ${customPrices[model.id] ? 'Uses prices you entered.' : 'Uses list prices.'}${cacheProblem ? ' A cache price is missing, so caching is left out.' : ''}`),
    block(html`<dl class="report-figures">${[
      { label: 'One session', value: formatEstimate(run.cost), detail: usesCache ? 'With caching' : 'Without caching' }, { label: 'A working day', value: formatEstimate(monthly / workingDays), detail: `${workingDays} days a month` },
      { label: 'A month', value: formatEstimate(monthly), detail: pluralize(settings.sessionsPerMonth, 'session', 'sessions') }, { label: 'A year', value: formatEstimate(monthly * MONTHS_PER_YEAR), detail: 'At the same pace' }].map(figure)}</dl>`),
    block(totalsChart([{ name: usesCache ? 'With caching' : 'Without caching', tone: 'first', values: listTotals(run) }, ...(usesCache ? [{ name: 'Without caching', tone: 'second', values: listTotals(withoutCache) }] : [])])),
    table([column('Part of one session', 40), amount('Tokens', 30), amount('Estimated cost', 30)], [...parts, ...(run.subagentCost > 0 ? [['Subagents', '', formatEstimate(run.subagentCost)]] : []), total(['One session', '', formatEstimate(run.cost)])])];
}

function tokenBlocks({ settings, model, result, usesCache }) {
  const parts = Object.entries(result.parts).filter(([, cost]) => cost > 0).map(([part, cost]) => [TOKEN_PARTS[part], formatEstimate(cost)]);
  return [subheading(`One API request on ${model.name}`), paragraph(`${formatNumber(settings.inputTokens)} input and ${formatNumber(settings.outputTokens + settings.reasoningTokens)} output tokens${usesCache ? ', with caching' : ''}.`),
    table([column('Part', 60), amount('Estimated cost', 40)], [...parts, total(['One request', formatEstimate(result.perRequest)]), total([`${pluralize(settings.requests, 'request', 'requests')} a month`, formatEstimate(result.total)])])];
}

function workflowBlocks({ rows, apiMonthly, isLowerBound, planEquivalent, isPlanEquivalentPartial }) {
  const active = rows.filter(({ isActive }) => isActive);
  if (active.length === 0) return [];
  return [subheading('Steps of your work'), table([column('Step', 32), column('Runs on', 24), amount('Tasks a month', 20), amount('At API rates, a month', 24)], [
    ...active.map(({ name, sourceId, isPaidPerToken, tasks, monthly }) => [name, isPaidPerToken ? 'API, billed by usage' : `Plan: ${findSourceName(sourceId)}`, formatNumber(tasks), monthly === null ? 'Unknown' : formatEstimate(monthly)]),
    total(['Steps on an API', '', '', formatTotal(apiMonthly, isLowerBound)]), total(['Steps in a plan, for comparison only', '', '', formatTotal(planEquivalent, isPlanEquivalentPartial)])])];
}

function roiSection({ roi: { inputs, cost, isLowerBound, result } }) {
  const showHours = (hours) => `${hours.toLocaleString('en-US', { maximumFractionDigits: 1 })} hours`;
  return [heading('ROI calculation', 'Built only from numbers you entered. Saved time has a value, but it is not income.'),
    table([column('Input', 64), amount('Value', 36)], [['Tasks a month', formatNumber(inputs.tasks)], ['Saved on each task', `${inputs.savedMinutes} min`], ['Checking and fixing each result', `${inputs.reviewMinutes + inputs.correctionMinutes} min`],
      ['Value of one hour', formatMoney(inputs.hourlyValue)], ['Monthly cost of AI tools', formatTotal(cost, isLowerBound)]]),
    table([column('Result a month', 64), amount('Estimate', 36)], [[result.netHours < 0 ? 'Net time lost' : 'Net time saved', showHours(Math.abs(result.netHours))], ['Value of net time', formatMoney(result.timeValue)],
      ['Return on cost', result.returnPercent === null ? 'Not defined' : `${Math.round(result.returnPercent).toLocaleString('en-US')}%`], total(['Value of time, minus cost', formatMoney(result.netResult)])]),
    ...(isLowerBound ? [note('A price is missing, so the real result is lower.')] : [])];
}

function teamSection({ team, state }) {
  const claimed = team.credits.filter(({ isClaimed }) => isClaimed);
  const open = team.credits.filter(({ isClaimed, saving }) => !isClaimed && saving > 0);
  return [heading('Team expenses', `Estimated from public list prices for ${pluralize(state.team.developers, 'developer', 'developers')}. Separate from your own stack.`),
    table([column('Item', 40), amount('Seats used', 18), amount('Seats billed', 18), amount('A month', 24)], [
      ...team.plans.map(({ plan, usedSeats, billedSeats, monthly }) => [plan.name, formatNumber(usedSeats), formatNumber(billedSeats), showAmount(monthly)]),
      ['API spending', '', '', formatMoney(team.apiCost)], ...claimed.map(({ name, saving }) => [`${name} credits, claimed`, '', '', formatMoney(-saving)]),
      total(['The team pays', '', '', formatTotal(team.monthly, team.isLowerBound)]), total(['Average for each developer', '', '', formatTotal(team.perDeveloper, team.isLowerBound)])]),
    ...open.map(({ name, saving }) => note(`${name} credits could cover ${formatMoney(saving)} a month. They are not claimed, so they are not deducted.`))];
}

function historySection({ snapshots }) {
  const largest = Math.max(1, ...snapshots.map(({ monthly }) => monthly));
  return [heading('Monthly spending history', 'The checkups you saved. Each one keeps the prices of its own month.'),
    block(html`<div class="report-bars">${snapshots.map(({ month, monthly, isLowerBound }) => barRow(formatMonth(month), [{ amount: monthly, tone: 'first' }], Math.max(0, monthly) / largest, formatTotal(monthly, isLowerBound)))}</div>`),
    table([column('Month', 24), column('Tools', 52), amount('You paid', 24)], snapshots.map(({ month, tools, monthly, isLowerBound }) => [formatMonth(month), tools.map(nameSubscription).join(', ') || 'API only', formatTotal(monthly, isLowerBound)]))];
}

function assumptionsSection(data, sectionIds) {
  const { stack, versions, state } = data;
  const sources = listSources(data, sectionIds);
  const facts = [
    'Prices are US dollars before tax. Your contract, region or currency can change them.',
    'This report is not a bill. Nothing in it was read from your accounts.',
    'Totals over 12 months repeat this month. They do not predict price changes.',
    'Most providers do not publish fixed limits, so this report does not say how much work a plan allows.',
    'Documented support means an official page describes it. It does not mean equal quality.',
    ...(stack.isLowerBound ? ['At least one price is missing. Missing prices are never counted as zero.'] : []),
    ...(Object.keys(state.customPrices).length > 0 ? ['Some model prices were entered by you and replace the list price.'] : []),
    ...(sectionIds.includes('labs') ? ['Agent sessions assume that every call adds the same number of tokens.'] : []),
  ];
  return [heading('Assumptions, sources and limits'), block(html`<ul class="report-list">${facts.map((fact) => html`<li>${fact}</li>`)}</ul>`),
    subheading('Price catalog used'), table([column('Catalog', 60), column('Checked', 40)], [['Plans and credits', formatDate(versions.plans)], ['Model prices', formatDate(versions.models)], ['Cache rules', formatDate(versions.cacheRules)]]),
    ...(sources.length > 0 ? [subheading('Official sources'), table([column('Source', 30), column('Address', 52), column('Checked', 18)], sources.map(({ name, url, verified }) => [name, html`<a href="${url}" target="_blank" rel="noopener noreferrer">${url.replace('https://', '')}</a>`, formatDate(verified)]))] : []),
    note(`Made with LiDa AI Cost Lab by LiDa Software, ${SITE_ADDRESS}. Product names belong to their owners. LiDa is not affiliated with them.`)];
}

const SECTION_BLOCKS = {
  stack: stackSection, expenses: expensesSection, subscriptions: subscriptionsSection, api: apiSection, benefits: benefitsSection, workflow: workflowSection, simulations: simulationsSection,
  optimizer: optimizerSection, scenarios: scenariosSection, labs: labsSection, roi: roiSection, team: teamSection, history: historySection, assumptions: assumptionsSection,
};
