import { clearPreview, drawCables, endCableDrag, moveCableDrag, previewConnections, startCableDrag, traceSource } from './cables.js';
import { findPointerIndex, hideChartValue, showChartValue } from './charts.js';
import { actionButton, segmentedControl, switchField } from './controls.js';
import { html, render } from './dom.js';
import { formatMoney } from './format.js';
import { icon } from './icons.js';
import { modelDialog } from './lab-parts.js';
import { findEntryPlan, findProduct } from './plans.js';
import { addApiProvider, addScenario, addSubscription, createSampleState, createState, deleteSavedState, parseNumber, readSavedState, removeSource,
  saveState, startPull, updateApiSpending, updatePull, updateScenario, updateSubscription } from './state.js';
import { advancedView } from './views-advanced.js';
import { boardView, findCostShares, listBoardStages } from './views-board.js';
import { simpleResults } from './views-simple.js';
import { findSliderValue, SESSION_PRESETS, TOKEN_PRESETS } from './workloads.js';

const application = document.getElementById('application');
const announcement = document.getElementById('announcement');
const drafts = new Map();
const ARROW_STEPS = { ArrowLeft: -1, ArrowRight: 1 };
const FIGURE_MILLISECONDS = 380;
const THEMES = { system: 'System theme', light: 'Light theme', dark: 'Dark theme' };
const shownAmounts = new Map();
const view = { agentChart: 'total', openModule: null, modelPicker: null };
let isClickSuppressed = false;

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
    <main id="main" class="page" tabindex="-1">${state.mode === 'simple' ? html`<div class="simple" id="simple">${boardView(state, drafts, view, date)}${simpleResults(state, drafts)}</div>` : advancedView(state, drafts, view, date)}</main>
    ${privacyFooter()}
    ${view.modelPicker ? modelDialog(view.modelPicker, state[view.modelPicker.field].modelId) : null}
    ${notice ? html`<div class="notice" id="notice" role="status"><p>${notice.text}</p>${notice.previousState ? actionButton({ id: 'undo', action: 'undo', label: 'Undo', style: 'link' }) : null}${actionButton({ id: 'dismiss', action: 'dismiss', label: 'Close', style: 'link' })}</div>` : null}`);
  const dialog = document.getElementById('model-dialog');
  if (dialog && !dialog.open) dialog.showModal();
  connectBoard(date);
  animateFigures();
}

function connectBoard(date) {
  const board = document.getElementById('board');
  if (!board) return;
  clearPreview(board);
  drawCables(board, listBoardStages(state, date), findCostShares(state));
}

function animateFigures() {
  const isStill = matchMedia('(prefers-reduced-motion: reduce)').matches;
  for (const figure of document.querySelectorAll('[data-amount]')) {
    const key = figure.closest('.kpi').id;
    const target = Number(figure.dataset.amount);
    const previous = shownAmounts.get(key);
    shownAmounts.set(key, target);
    if (!isStill && previous !== undefined && previous !== target) countTo(figure, previous, target);
  }
}

function countTo(figure, from, target) {
  const finalText = figure.textContent;
  const startedAt = performance.now();
  const step = (now) => {
    if (Number(figure.dataset.amount) !== target) return;
    const elapsed = Math.min(1, Math.max(0, now - startedAt) / FIGURE_MILLISECONDS);
    figure.textContent = elapsed === 1 ? finalText : formatMoney(Math.round(from + (target - from) * (1 - (1 - elapsed) ** 3)));
    if (elapsed < 1) requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
}

function pageHeader() {
  return html`<header class="site-header" id="site-header"><div class="site-header-content">
    <a class="brand" href="/tools/ai-cost-lab"><span class="brand-symbol" aria-hidden="true">${icon('plug')}</span>LiDa AI Cost Lab</a>
    ${segmentedControl({ id: 'mode', legend: 'Level of detail', isLegendHidden: true, options: [{ value: 'simple', label: 'Simple' }, { value: 'advanced', label: 'Advanced' }], selected: state.mode })}
    ${segmentedControl({ id: 'theme', legend: 'Color theme', isLegendHidden: true, hasIconsOnly: true, options: Object.entries(THEMES).map(([value, label]) => ({ value, label, iconName: value })), selected: state.theme })}
  </div></header>`;
}

function privacyFooter() {
  return html`<footer class="privacy" id="privacy"><div class="page"><span class="privacy-symbol">${icon('lock')}</span><div><h2>Your numbers stay in this browser</h2><p>No account, no analytics and no ads on this page. ${isRemembered ? 'Your stack is saved on this device.' : 'Nothing is saved, so closing this tab clears your stack.'}</p></div>
    <div class="privacy-controls">${switchField({ id: 'remember', field: 'remember', label: 'Remember on this device', isOn: isRemembered })}
    ${actionButton({ id: 'clear', action: 'clear', label: isRemembered ? 'Clear and delete saved data' : 'Clear my stack', style: 'quiet' })}</div>
    <p class="hint">Estimates in US dollars before tax. Names and logos belong to their owners and only identify the tools. LiDa is not affiliated with them. This is a prototype.</p></div></footer>`;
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
  'toggle-details': (target) => {
    view.openModule = view.openModule === target ? null : target;
    show();
  },
  'open-models': (target) => {
    view.modelPicker = { field: target, search: '' };
    show();
    document.getElementById('model-search').focus();
    document.querySelector('#model-list [aria-current]').scrollIntoView({ block: 'center' });
  },
  'close-models': closeModels,
  'choose-model': (target) => {
    const { field } = view.modelPicker;
    state = { ...state, [field]: { ...state[field], modelId: target } };
    closeModels();
    update(state);
  },
  'compare-model': (target) => changeToken({ modelId: target }),
  'go-simple': () => update({ ...state, mode: 'simple' }),
  'add-scenario': (target) => update(addScenario(state, target)),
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

function closeModels() {
  const { field } = view.modelPicker;
  view.modelPicker = null;
  show();
  document.getElementById(`${field}-model`).focus();
}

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
  announcement.textContent = document.getElementById('outcome').dataset.announcement;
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
  'session-preset': (presetId) => applyPreset('session', SESSION_PRESETS[presetId]),
  'token-preset': (presetId) => applyPreset('token', TOKEN_PRESETS[presetId]),
  'agent-chart-view': (value) => {
    view.agentChart = value;
    show();
  },
  'session-cached': (isCached) => changeSession({ isCached }),
  session: (value, target) => changeSession({ [target]: value }),
  token: (value, target) => changeToken({ [target]: value }),
  'break-even-plan': (breakEvenPlanId) => update({ ...state, breakEvenPlanId }),
  'allowance-usage': (allowanceUsage) => update({ ...state, allowanceUsage: allowanceUsage ?? 0 }),
  'growth-percent': (growthPercent) => update({ ...state, growthPercent }),
  'scenario-plan': changeScenarioPlan,
  'scenario-api': (apiMultiplier, target) => update(updateScenario(state, Number(target), { apiMultiplier })),
  'scenario-price': (priceChangePercent, target) => update(updateScenario(state, Number(target), { priceChangePercent })),
};

function applyPreset(section, { values }) {
  drafts.clear();
  update({ ...state, [section]: { ...state[section], ...values } });
}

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
  if (button && !isClickSuppressed) actions[button.dataset.action](button.dataset.target);
  if (event.target.id === 'model-dialog') closeModels();
});

application.addEventListener('cancel', (event) => {
  event.preventDefault();
  closeModels();
}, true);

application.addEventListener('input', ({ target }) => {
  const { field, limit, slider, target: fieldTarget } = target.dataset;
  if (target.id === 'model-search') {
    view.modelPicker.search = target.value;
    show();
  }
  if (!field) return;
  if (slider) {
    drafts.delete(target.id.replace(/-slider$/, ''));
    fields[field](findSliderValue(slider, Number(target.value)), fieldTarget);
    return;
  }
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

application.addEventListener('pointerdown', (event) => {
  const outlet = event.target.closest('button.outlet');
  if (!outlet || event.button !== 0 || state.pull) return;
  outlet.setPointerCapture(event.pointerId);
  startCableDrag(outlet.dataset.target, event);
});

application.addEventListener('pointermove', moveCableDrag);

for (const type of ['pointerup', 'pointercancel']) {
  application.addEventListener(type, (event) => {
    const outlet = event.target.closest('button.outlet');
    if (!endCableDrag(event)) return;
    isClickSuppressed = true;
    setTimeout(() => {
      isClickSuppressed = false;
    });
    actions.pull(outlet.dataset.target);
  });
}

function showConnections({ target }) {
  const board = document.getElementById('board');
  if (!board) return;
  traceSource(board, target.closest('[data-trace]')?.dataset.trace ?? null);
  const preview = target.closest('[data-preview]');
  if (preview) previewConnections(board, preview, findEntryPlan(findProduct(preview.dataset.preview)).documentedStages);
  else clearPreview(board);
}

application.addEventListener('pointerover', showConnections);
application.addEventListener('focusin', showConnections);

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

new ResizeObserver(() => connectBoard(findToday())).observe(application);

show();
