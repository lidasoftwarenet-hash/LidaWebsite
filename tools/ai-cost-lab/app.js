import { drawCables } from './cables.js';
import { findPointerIndex, hideChartValue, showChartValue } from './charts.js';
import { actionButton, segmentedControl, selectField, switchField } from './controls.js';
import { html, render } from './dom.js';
import { findProduct } from './plans.js';
import { addApiProvider, addScenario, addSubscription, createSampleState, createState, deleteSavedState, parseNumber, readSavedState, removeSource,
  saveState, startPull, updateApiSpending, updatePull, updateScenario, updateSubscription } from './state.js';
import { advancedView } from './views-advanced.js';
import { boardView, listBoardStages } from './views-board.js';
import { simpleResults } from './views-simple.js';

const application = document.getElementById('application');
const announcement = document.getElementById('announcement');
const drafts = new Map();
const ARROW_STEPS = { ArrowLeft: -1, ArrowRight: 1 };

const saved = openStorage();
let state = saved.state;
let isRemembered = saved.isRemembered;
let notice = saved.problem ? { text: saved.problem, previousState: null } : null;

function openStorage() {
  try {
    return readSavedState(window.localStorage);
  } catch {
    return { state: createState(), isRemembered: false, problem: 'This browser blocks storage, so your stack cannot be saved.' };
  }
}

function findToday() {
  const now = new Date();
  return [now.getFullYear(), now.getMonth() + 1, now.getDate()].map((part) => String(part).padStart(2, '0')).join('-');
}

function update(nextState) {
  state = nextState;
  if (isRemembered && !saveState(window.localStorage, state)) {
    isRemembered = false;
    notice = { text: 'This browser could not save your stack. It is still open here.', previousState: null };
  }
  show();
}

function show() {
  const date = findToday();
  document.documentElement.dataset.theme = state.theme;
  render(application, html`${pageHeader()}
    <main id="main" class="page" tabindex="-1">${state.mode === 'simple' ? html`<div class="simple" id="simple">${boardView(state, drafts, date)}${simpleResults(state, drafts)}</div>` : advancedView(state, drafts, date)}</main>
    ${privacyFooter()}
    ${notice ? html`<div class="notice" id="notice" role="status"><p>${notice.text}</p>${notice.previousState ? actionButton({ id: 'undo', action: 'undo', label: 'Undo', style: 'link' }) : null}${actionButton({ id: 'dismiss', action: 'dismiss', label: 'Close', style: 'link' })}</div>` : null}`);
  const board = document.getElementById('board');
  if (board) drawCables(board, listBoardStages(state, date));
}

function pageHeader() {
  return html`<header class="site-header" id="site-header"><div class="site-header-content">
    <a class="brand" href="/tools/ai-cost-lab">LiDa AI Cost Lab</a>
    ${segmentedControl({ id: 'mode', legend: 'Level of detail', isLegendHidden: true, options: [{ value: 'simple', label: 'Simple' }, { value: 'advanced', label: 'Advanced' }], selected: state.mode })}
    ${selectField({ id: 'theme', field: 'theme', label: 'Color theme', isLabelHidden: true, options: [{ value: 'system', label: 'System theme' }, { value: 'light', label: 'Light theme' }, { value: 'dark', label: 'Dark theme' }], selected: state.theme })}
  </div></header>`;
}

function privacyFooter() {
  return html`<footer class="privacy" id="privacy"><div class="page"><div><h2>Your numbers stay in this browser</h2><p>No account, no analytics and no ads on this page. ${isRemembered ? 'Your stack is saved on this device.' : 'Nothing is saved, so closing this tab clears your stack.'}</p></div>
    <div class="privacy-controls">${switchField({ id: 'remember', field: 'remember', label: 'Remember on this device', isOn: isRemembered })}
    ${actionButton({ id: 'clear', action: 'clear', label: isRemembered ? 'Clear my stack and delete saved data' : 'Clear my stack', style: 'quiet' })}</div>
    <p class="hint">Estimates in US dollars before tax. LiDa is not affiliated with the companies named here. This is a prototype.</p></div></footer>`;
}

const actions = {
  add: (target) => update({ ...addSubscription(state, target), pull: null }),
  'add-api': (target) => update(addApiProvider(state, target)),
  remove: (target) => replaceState(removeSource(state, target), 'Removed.'),
  pull: (target) => openSimulation(startPull(state, target)),
  'try-cancel': (target) => openSimulation(updatePull(startPull(state, target), { event: 'cancelled' })),
  'plug-back': closeSimulation,
  sample: () => update(createSampleState(state)),
  clear: clearStack,
  lab: (target) => update({ ...state, activeLab: target }),
  'go-simple': () => update({ ...state, mode: 'simple' }),
  'add-scenario': () => update(addScenario(state)),
  'remove-scenario': (target) => replaceState({ ...state, scenarios: state.scenarios.filter(({ id }) => String(id) !== target) }, 'Scenario deleted.'),
  undo: () => {
    const { previousState } = notice;
    notice = null;
    update(previousState);
  },
  dismiss: () => {
    notice = null;
    show();
  },
};

function replaceState(nextState, text) {
  notice = { text, previousState: state };
  drafts.clear();
  update(nextState);
}

function clearStack() {
  const previousState = state;
  const isDeleted = !isRemembered || deleteSavedState(window.localStorage);
  isRemembered = false;
  drafts.clear();
  notice = { text: isDeleted ? 'Your stack is cleared.' : 'Your stack is cleared, but the browser did not delete the saved copy.', previousState };
  update({ ...createState(), mode: state.mode, theme: state.theme });
}

function openSimulation(nextState) {
  const wasOpen = state.pull !== null;
  update(nextState);
  if (!wasOpen) document.getElementById('opening').scrollIntoView({ block: 'start', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
  document.getElementById(`pull-${state.pull.productId}`).focus({ preventScroll: true });
  announceOutcome();
}

function closeSimulation() {
  const { productId } = state.pull;
  drafts.delete('pull-extra');
  update({ ...state, pull: null });
  document.getElementById(`pull-${productId}`).focus({ preventScroll: true });
  announcement.textContent = `${findProduct(productId).name} is plugged back in.`;
}

function announceOutcome() {
  announcement.textContent = `${document.getElementById('outcome').innerText} ${document.getElementById('total').innerText}`;
}

const changePull = (changes) => {
  update(updatePull(state, changes));
  announceOutcome();
};
const changeSession = (changes) => update({ ...state, session: { ...state.session, ...changes } });
const changeToken = (changes) => update({ ...state, token: { ...state.token, ...changes } });

const fields = {
  mode: (value) => update({ ...state, mode: value }),
  theme: (value) => update({ ...state, theme: value }),
  remember: changeRemembering,
  plan: (planId, target) => update(updateSubscription(state, target, { planId })),
  frequency: (frequency, target) => update(updateSubscription(state, target, { frequency })),
  payer: (payer, target) => update(updateSubscription(state, target, { payer })),
  annual: (isAnnual, target) => update(updateSubscription(state, target, { billing: isAnnual ? 'annual' : 'monthly' })),
  claim: (creditClaimed, target) => update(updateSubscription(state, target, { creditClaimed })),
  price: (priceOverride, target) => update(updateSubscription(state, target, { priceOverride })),
  'api-amount': (amount, target) => update(updateApiSpending(state, target, { amount })),
  'api-channel': (channel, target) => update(updateApiSpending(state, target, { channel })),
  assign: (sourceId, target) => update({ ...state, assignments: { ...state.assignments, [target]: sourceId } }),
  essential: (isEssential, target) => update({ ...state, essentials: isEssential ? [...state.essentials, target] : state.essentials.filter((stageId) => stageId !== target) }),
  budget: (budget) => update({ ...state, budget }),
  'pull-event': (event) => changePull({ event }),
  'pull-response': (response) => changePull({ response }),
  'pull-frequency': (limitFrequency) => changePull({ limitFrequency }),
  'pull-fallback': (fallbackProductId) => changePull({ fallbackProductId }),
  'pull-extra': (extraCost) => changePull({ extraCost }),
  'pull-estimate': (usesLabEstimate) => changePull({ usesLabEstimate }),
  'session-model': (modelId) => changeSession({ modelId }),
  'session-cached': (isCached) => changeSession({ isCached }),
  session: (value, target) => changeSession({ [target]: value }),
  'token-model': (modelId) => changeToken({ modelId }),
  token: (value, target) => changeToken({ [target]: value }),
  'break-even-plan': (breakEvenPlanId) => update({ ...state, breakEvenPlanId }),
  'allowance-usage': (allowanceUsage) => update({ ...state, allowanceUsage: allowanceUsage ?? 0 }),
  'growth-percent': (growthPercent) => update({ ...state, growthPercent }),
  'scenario-plan': changeScenarioPlan,
  'scenario-api': (apiMultiplier, target) => update(updateScenario(state, Number(target), { apiMultiplier })),
  'scenario-price': (priceChangePercent, target) => update(updateScenario(state, Number(target), { priceChangePercent })),
};

function changeRemembering(shouldRemember) {
  if (shouldRemember) {
    isRemembered = true;
    update(state);
    return;
  }
  isRemembered = !deleteSavedState(window.localStorage);
  notice = { text: isRemembered ? 'The browser did not delete the saved copy.' : 'The saved copy is deleted. Your stack stays open in this tab.', previousState: null };
  show();
}

function changeScenarioPlan(planId, target) {
  const [scenarioId, productId] = target.split(':');
  const { planChanges } = state.scenarios.find(({ id }) => String(id) === scenarioId);
  const { [productId]: _previousChange, ...otherChanges } = planChanges;
  update(updateScenario(state, Number(scenarioId), { planChanges: planId === 'same' ? otherChanges : { ...otherChanges, [productId]: planId } }));
}

application.addEventListener('click', (event) => {
  const button = event.target.closest('[data-action]');
  if (button) actions[button.dataset.action](button.dataset.target);
});

application.addEventListener('input', ({ target }) => {
  const { field, limit, target: fieldTarget } = target.dataset;
  if (!field) return;
  if (!limit) {
    fields[field](target.type === 'checkbox' ? target.checked : target.value, fieldTarget);
    return;
  }
  const { value, problem } = parseNumber(target.value, limit);
  drafts.set(target.id, { text: target.value, problem });
  if (problem) show();
  else fields[field](value, fieldTarget);
});

application.addEventListener('focusout', ({ target }) => {
  if (drafts.get(target.id)?.problem === null) drafts.delete(target.id);
});

application.addEventListener('submit', (event) => event.preventDefault());

application.addEventListener('pointermove', (event) => {
  const plot = event.target.closest('[data-chart]');
  if (plot) showChartValue(plot, findPointerIndex(plot, event.clientX));
});

application.addEventListener('pointerout', (event) => {
  const plot = event.target.closest('[data-chart]');
  if (plot && !plot.contains(event.relatedTarget) && document.activeElement !== plot) hideChartValue(plot);
});

application.addEventListener('focusout', ({ target }) => {
  if (target.dataset.chart) hideChartValue(target);
});

application.addEventListener('keydown', (event) => {
  const plot = event.target.closest('[data-chart]');
  if (plot && ARROW_STEPS[event.key]) {
    event.preventDefault();
    const text = showChartValue(plot, Number(plot.dataset.index ?? 0) + ARROW_STEPS[event.key]);
    plot.querySelector('[aria-live]').textContent = text;
  }
});

new ResizeObserver(() => {
  const board = document.getElementById('board');
  if (board) drawCables(board, listBoardStages(state, findToday()));
}).observe(application);

show();
