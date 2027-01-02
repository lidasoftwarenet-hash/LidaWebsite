import { clearPreview, drawCables, endCableDrag, moveCableDrag, previewConnections, startCableDrag, traceSource } from './cables.js';
import { createSnapshot } from './checkup.js';
import { findPointerIndex, hideChartValue, showChartValue } from './charts.js';
import { actionButton, segmentedControl, switchField } from './controls.js';
import { html, render } from './dom.js';
import { exportDialog, findReportTitle, hasReport, openExportCenter } from './export-center.js';
import { formatDate, formatMoney } from './format.js';
import { icon } from './icons.js';
import { modelDialog, planDialog } from './lab-parts.js';
import { isApiSource } from './marks.js';
import { optimizeStack, STRATEGIES } from './optimizer.js';
import { CATALOG_VERIFIED, findEntryPlan, findPriceAge, findProduct } from './plans.js';
import { createReportBlocks } from './report-document.js';
import { layOutReport } from './report-pages.js';
import { ROI_EXAMPLE } from './roi.js';
import { createCsv } from './spreadsheets.js';
import { addApiProvider, addCustomTool, addScenario, addScenarioWith, addSubscription, addTeamPlan, assignSource, changeBackup, changeComparedModel, changeLock, changeNeed, changeRoutedStage, changeTeamClaim,
  changeWorkflowStage, createSampleState, createState, deleteSavedState, duplicateScenario, parseNumber, readSavedState, removeCustomPrices, removeSource, removeTeamPlan, saveSnapshot, saveState, startPull,
  updateApiSpending, updateCustomPrice, updatePull, updateScenario, updateSubscription, updateTeam, updateTeamPlan } from './state.js';
import { resizeTeam } from './team.js';
import { createExport, MAXIMUM_FILE_BYTES, readExport, TOO_LARGE } from './transfer.js';
import { advancedView } from './views-advanced.js';
import { boardView, findCostShares, listBoardStages, toKey } from './views-board.js';
import { simpleResults } from './views-simple.js';
import { applyWorkflowSpending, calculateWorkflow } from './workflow.js';
import { findSliderValue, SESSION_PRESETS, TOKEN_PRESETS } from './workloads.js';
import { verified as MODEL_PRICES_VERIFIED } from '../ai-selector/data.js';

const application = document.getElementById('application');
const announcement = document.getElementById('announcement');
const printArea = document.getElementById('print-area');
const drafts = new Map();
const ARROW_STEPS = { ArrowLeft: -1, ArrowRight: 1 };
const FIGURE_MILLISECONDS = 380;
const NOTICE_MILLISECONDS = 6_000;
const UNDO_MILLISECONDS = 12_000;
const NOTICE_IN_USE_MILLISECONDS = 2_000;
const THEMES = { system: 'System theme', light: 'Light theme', dark: 'Dark theme' };
const shownAmounts = new Map();
const finalTexts = new WeakMap();
const view = { agentChart: 'total', openModule: null, modelPicker: null, tracedSource: null, openScenario: null, customTool: { name: '', problem: null }, exportCenter: null, isRemembered: false };
let isClickSuppressed = false;
let noticeTimer = null;

const saved = openStorage();
let state = saved.state;
let isRemembered = saved.isRemembered;
let notice = null;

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

function update(nextState, text = null, previousState = null) {
  state = nextState;
  const isSaved = !isRemembered || saveState(window.localStorage, state);
  isRemembered &&= isSaved;
  setNotice(isSaved ? text : 'This browser could not save your stack. It is still open here.', previousState);
  show();
}

const hasUnsavedStack = () => !isRemembered && !state.isSample && state.subscriptions.length + state.apiSpending.length > 0;

function setNotice(text, previousState = null) {
  clearTimeout(noticeTimer);
  notice = text ? { text, previousState } : null;
  if (notice) noticeTimer = setTimeout(expireNotice, previousState ? UNDO_MILLISECONDS : NOTICE_MILLISECONDS);
}

function expireNotice() {
  if (document.getElementById('notice').matches(':hover, :focus-within')) {
    noticeTimer = setTimeout(expireNotice, NOTICE_IN_USE_MILLISECONDS);
    return;
  }
  setNotice(null);
  show();
}

function show() {
  const date = findToday();
  document.documentElement.dataset.theme = state.theme;
  view.isRemembered = isRemembered;
  render(application, html`${pageHeader()}
    <main id="main" class="page" tabindex="-1">${priceAgeNotice(date)}${state.mode === 'simple' ? html`<div class="simple" id="simple">${boardView(state, drafts, view, date)}${simpleResults(state, drafts)}</div>` : advancedView(state, drafts, view, date)}</main>
    ${privacyFooter()}
    ${view.modelPicker ? (view.modelPicker.field === 'plan' ? planDialog : modelDialog)(view.modelPicker, findPickedModel(view.modelPicker.field)) : null}
    ${view.exportCenter ? exportDialog(view.exportCenter, isRemembered) : null}
    ${notice ? html`<div class="notice" id="notice" role="status"><p>${notice.text}</p>${notice.previousState ? actionButton({ id: 'undo', action: 'undo', label: 'Undo', style: 'link' }) : null}${actionButton({ id: 'dismiss', action: 'dismiss', label: 'Close', style: 'link' })}</div>` : null}`);
  const dialog = application.querySelector('dialog');
  if (dialog && !dialog.open) dialog.showModal();
  scaleReportPreview();
  connectBoard(date);
  animateFigures();
}

function priceAgeNotice(date) {
  const oldest = [CATALOG_VERIFIED, MODEL_PRICES_VERIFIED].sort()[0];
  const age = findPriceAge(oldest, date);
  if (age === 'fresh') return null;
  return html`<p class="price-age" id="price-age"><strong>${age === 'stale' ? 'These prices may be out of date.' : 'Check these prices before you decide.'}</strong> We last checked them on ${formatDate(oldest)}. Every price has a link to its official page.</p>`;
}

function connectBoard(date) {
  const board = document.getElementById('board');
  if (!board) return;
  clearPreview(board);
  drawCables(board, listBoardStages(state, date), findCostShares(state));
  traceSource(board, view.tracedSource);
  board.classList.toggle('is-focused', view.tracedSource !== null);
}

function animateFigures() {
  const isStill = matchMedia('(prefers-reduced-motion: reduce)').matches;
  for (const figure of document.querySelectorAll('[data-amount]')) {
    const key = figure.closest('.kpi').id;
    const target = Number(figure.dataset.amount);
    const previous = shownAmounts.get(key);
    shownAmounts.set(key, target);
    finalTexts.set(figure, figure.textContent);
    if (!isStill && previous !== undefined && previous !== target) countTo(figure, previous, target);
  }
}

function countTo(figure, from, target) {
  const startedAt = performance.now();
  const step = (now) => {
    if (Number(figure.dataset.amount) !== target) return;
    const elapsed = Math.min(1, Math.max(0, now - startedAt) / FIGURE_MILLISECONDS);
    figure.textContent = elapsed === 1 ? finalTexts.get(figure) : formatMoney(Math.round(from + (target - from) * (1 - (1 - elapsed) ** 3)));
    if (elapsed < 1) requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
}

function pageHeader() {
  return html`<header class="site-header" id="site-header"><div class="site-header-content">
    <div class="brand"><span class="brand-symbol" aria-hidden="true">${icon('plug')}</span><span class="brand-text">LiDa AI Cost Lab<span class="tagline">Build smarter. Spend smarter.</span></span></div>
    ${segmentedControl({ id: 'mode', legend: 'Level of detail', isLegendHidden: true, options: [{ value: 'simple', label: 'Simple' }, { value: 'advanced', label: 'Advanced' }], selected: state.mode })}
    ${actionButton({ id: 'open-export', action: 'open-export', label: html`<span>Export</span>`, accessibleName: 'Export', iconName: 'download' })}
    ${segmentedControl({ id: 'theme', legend: 'Color theme', isLegendHidden: true, hasIconsOnly: true, options: Object.entries(THEMES).map(([value, label]) => ({ value, label, iconName: value })), selected: state.theme })}
  </div></header>`;
}

function privacyFooter() {
  return html`<footer class="privacy" id="privacy"><div class="page"><span class="privacy-symbol">${icon('lock')}</span><div><h2>Your numbers stay in this browser</h2><p>No account, no analytics and no ads on this page. ${isRemembered ? 'Your stack is saved on this device.' : 'Nothing is saved, so closing this tab clears your stack.'}</p><p class="hint">A saved stack is not encrypted. Other pages of this website share the same browser storage and could technically read it.</p></div>
    <div class="privacy-controls">${switchField({ id: 'remember', field: 'remember', label: 'Remember on this device', isOn: isRemembered })}
    ${actionButton({ id: 'open-data', action: 'open-export', target: 'backup', label: 'Export or import', style: 'quiet' })}
    ${actionButton({ id: 'clear', action: 'clear', label: isRemembered ? 'Clear and delete saved data' : 'Clear my stack', style: 'quiet' })}</div>
    <p class="hint">Estimates in US dollars before tax. Names and logos belong to their owners and only identify the tools. LiDa is not affiliated with them.</p></div></footer>`;
}

const actions = {
  add: (target) => update({ ...addSubscription(state, target), pull: null }),
  'add-api': (target) => update(addApiProvider(state, target)),
  remove: (target) => replaceState(removeSource(state, target), 'Removed.'),
  pull: (target) => openSimulation(startPull(state, target)),
  'try-cancel': (target) => openSimulation(updatePull(startPull(state, target), { event: 'cancelled' })),
  'plug-back': closeSimulation,
  trace: (target) => {
    view.tracedSource = view.tracedSource === target ? null : target;
    show();
  },
  'add-custom': addOwnTool,
  'fill-price': openPriceField,
  need: (target) => {
    update(changeNeed(state, target, true));
    document.getElementById(`assign-${target}`).focus({ preventScroll: true });
  },
  skip: skipStage,
  sample: loadSample,
  clear: clearStack,
  lab: (target) => update({ ...state, activeLab: target }),
  'open-lab': openLab,
  'toggle-details': (target) => {
    view.openModule = view.openModule === target ? null : target;
    show();
  },
  'open-models': (target) => {
    view.modelPicker = { field: target, search: '' };
    show();
    document.getElementById('model-search').focus();
    document.querySelector('#model-list [aria-current]')?.scrollIntoView({ block: 'center' });
  },
  'close-models': closeModels,
  'choose-model': (target) => {
    state = changePickedModel(view.modelPicker.field, target);
    closeModels();
    update(state);
  },
  'clear-model': (target) => {
    update(changePickedModel(target, null));
    document.getElementById(`${target}-model`).focus({ preventScroll: true });
  },
  'without-cache': (target) => {
    drafts.delete('token-cachedTokens');
    drafts.delete('token-writtenTokens');
    const isToken = target === 'token';
    update(isToken ? { ...state, token: { ...state.token, cachedTokens: 0, writtenTokens: 0 } } : { ...state, session: { ...state.session, isCached: false } });
    document.getElementById(isToken ? 'token-model' : state.activeLab === 'subscription' ? 'edit-session' : 'session-model').focus({ preventScroll: true });
  },
  'enter-prices': openPriceEditor,
  'reset-prices': (target) => {
    replaceState(removeCustomPrices(state, findPickedModel(target)), 'Back to list prices.');
    document.querySelector(`#${target}-prices summary`).focus({ preventScroll: true });
  },
  'compare-model': (target) => changeToken({ modelId: target }),
  'uncompare-model': (target) => update(changeComparedModel(state, target, false)),
  'go-simple': () => update({ ...state, mode: 'simple' }),
  'add-scenario': (target) => showNewScenario(addScenario(state, target)),
  'duplicate-scenario': (target) => showNewScenario(duplicateScenario(state, Number(target)), 'Scenario copied.'),
  'open-scenario': (target) => {
    view.openScenario = Number(target);
    show();
  },
  'apply-alternative': saveAlternative,
  'use-workflow': () => replaceState(applyWorkflowSpending(state, calculateWorkflow(state, findToday())), 'The estimate is now your API spending.'),
  'roi-example': () => {
    drafts.clear();
    update({ ...state, roi: { ...state.roi, ...ROI_EXAMPLE } }, 'These numbers are made up. Replace them with your own.');
  },
  'add-team-plan': (target) => update(addTeamPlan(state, target)),
  'remove-team-plan': (target) => replaceState(removeTeamPlan(state, target), 'Removed.'),
  'save-snapshot': () => update(saveSnapshot(state, createSnapshot(state, findToday())), isRemembered ? 'Checkup saved on this device.' : 'Checkup saved for this visit.'),
  'remove-snapshot': (target) => replaceState({ ...state, snapshots: state.snapshots.filter(({ month }) => month !== target) }, 'Checkup deleted.'),
  'remove-snapshots': () => replaceState({ ...state, snapshots: [] }, 'All checkups are deleted.'),
  'open-export': openExport,
  'close-export': closeExport,
  'print-report': printReport,
  'download-spreadsheet': () => {
    const { spreadsheets, spreadsheetId, data } = view.exportCenter;
    const spreadsheet = spreadsheets.find(({ id }) => id === spreadsheetId);
    downloadFile(`${spreadsheet.fileName}-${data.date}.csv`, 'text/csv;charset=utf-8', createCsv(spreadsheet));
  },
  'download-backup': () => downloadFile(`LiDa-AI-Stack-Backup-${findToday()}.json`, 'application/json', createExport(state, findToday())),
  'cancel-import': () => changeExport({ incoming: null, feedback: 'Nothing was replaced.' }),
  'confirm-import': confirmImport,
  'remove-scenario': (target) => replaceState({ ...state, scenarios: state.scenarios.filter(({ id }) => String(id) !== target) }, 'Scenario deleted.'),
  undo: () => {
    update(notice.previousState);
  },
  dismiss: () => {
    setNotice(null);
    show();
  },
};

function findPickedModel(field) {
  if (field === 'session' || field === 'token') return state[field].modelId;
  if (field === 'subagent') return state.session.subagentModelId;
  if (field === 'compare') return null;
  if (field === 'plan') return state.breakEvenPlanId;
  if (field === 'route') return state.workflow.routeModelId;
  const [kind, name, scenarioId] = field.split('-');
  if (kind === 'workflow') return state.workflow.stages[name].modelId;
  const scenario = findScenario(scenarioId);
  return name === 'session' ? scenario.session.modelId : scenario.workflowModelId;
}

function changePickedModel(field, modelId) {
  if (field === 'session' || field === 'token') return { ...state, [field]: { ...state[field], modelId } };
  if (field === 'subagent') return { ...state, session: { ...state.session, subagentModelId: modelId } };
  if (field === 'compare') return changeComparedModel(state, modelId, true);
  if (field === 'plan') return { ...state, breakEvenPlanId: modelId };
  if (field === 'route') return { ...state, workflow: { ...state.workflow, routeModelId: modelId } };
  const [kind, name, scenarioId] = field.split('-');
  if (kind === 'workflow') return changeWorkflowStage(state, name, { modelId });
  return updateScenario(state, Number(scenarioId), name === 'session' ? { session: { ...findScenario(scenarioId).session, modelId } } : { workflowModelId: modelId });
}

const findScenario = (scenarioId) => state.scenarios.find(({ id }) => id === Number(scenarioId));

function openLab(labId) {
  update({ ...state, mode: 'advanced', activeLab: labId });
  window.scrollTo(0, 0);
  document.getElementById(`lab-${labId}`).focus({ preventScroll: true });
}

function loadSample() {
  const sample = createSampleState(state);
  if (state.scenarios.length + state.snapshots.length > 0) replaceState(sample, 'Sample loaded. Your scenarios and checkups were replaced.');
  else update(sample);
}

function addOwnTool() {
  const { state: nextState, problem } = addCustomTool(state, view.customTool.name);
  if (problem) {
    view.customTool.problem = problem;
    show();
    document.getElementById('custom-name').focus({ preventScroll: true });
    return;
  }
  view.customTool = { name: '', problem: null };
  view.openModule = nextState.subscriptions.at(-1).productId;
  update({ ...nextState, pull: null });
}

function showNewScenario(nextState, text = null) {
  view.openScenario = nextState.scenarios.at(-1).id;
  update(nextState, text);
}

function saveAlternative(strategyId) {
  const { strategyIds, planChanges, addedPlans } = optimizeStack(state, findToday()).alternatives.find((alternative) => alternative.strategyIds.includes(strategyId));
  const { name } = STRATEGIES[strategyIds[0]];
  const previousState = state;
  const nextState = addScenarioWith(state, { name, planChanges, addedPlans });
  view.openScenario = nextState.scenarios.at(-1).id;
  update({ ...nextState, activeLab: 'scenario' }, `${name} is saved as a scenario. Your stack did not change.`, previousState);
  window.scrollTo(0, 0);
}

function downloadFile(name, type, text) {
  const url = URL.createObjectURL(new Blob([text], { type }));
  const link = Object.assign(document.createElement('a'), { href: url, download: name });
  link.click();
  setTimeout(() => URL.revokeObjectURL(url));
  changeExport({ feedback: `${name} was sent to your downloads.` });
}

function openExport(format) {
  view.exportCenter = { ...openExportCenter(state, findToday()), openedBy: document.activeElement.id };
  changeExport({ format: format ?? 'report' });
}

function changeExport(changes) {
  view.exportCenter = { ...view.exportCenter, feedback: null, ...changes };
  const { data, paper, sectionIds, format } = view.exportCenter;
  const title = findReportTitle(view.exportCenter);
  const isPrintable = format === 'report' && hasReport(view.exportCenter);
  if (isPrintable) view.exportCenter.sheets = layOutReport(printArea, createReportBlocks(data, { title, sectionIds }), { title, paper, date: data.date, isSample: data.isSample });
  else printArea.replaceChildren();
  show();
}

function closeExport() {
  const { openedBy } = view.exportCenter;
  view.exportCenter = null;
  printArea.replaceChildren();
  show();
  document.getElementById(openedBy)?.focus();
}

function scaleReportPreview() {
  const preview = document.getElementById('report-preview');
  const page = preview?.querySelector('.sheet');
  if (page) preview.style.setProperty('--preview-scale', Math.min(1, preview.querySelector('.sheet-frame').clientWidth / printArea.querySelector('.sheet').offsetWidth));
}

function printReport() {
  const pageTitle = document.title;
  window.addEventListener('afterprint', () => {
    document.title = pageTitle;
  }, { once: true });
  document.title = `LiDa-AI-Cost-Report-${view.exportCenter.data.date}`;
  changeExport({ feedback: 'The print window was opened.' });
  window.print();
}

async function importFile(input) {
  const [file] = input.files;
  if (!file) return;
  const incoming = await readImport(file);
  input.value = '';
  if (view.exportCenter) changeExport(incoming.problem ? { incoming: null, importProblem: incoming.problem } : { incoming, importProblem: null });
}

async function readImport(file) {
  if (file.size > MAXIMUM_FILE_BYTES) return { problem: TOO_LARGE };
  try {
    return readExport(await file.text());
  } catch (error) {
    console.error('The backup file could not be read.', error);
    return { problem: 'This browser could not read the file. Try again or choose another one.' };
  }
}

function confirmImport() {
  const { state: imported } = view.exportCenter.incoming;
  closeExport();
  view.openScenario = null;
  replaceState({ ...imported, theme: state.theme, mode: state.mode, activeLab: state.activeLab }, 'Your backup is open.');
}

function skipStage(stageId) {
  update(changeNeed(state, stageId, false));
  document.getElementById(`need-${stageId}`).focus({ preventScroll: true });
}

function openPriceField(sourceId) {
  const key = isApiSource(sourceId) ? toKey(sourceId) : sourceId;
  const fieldName = isApiSource(sourceId) ? key.replace('api-', 'amount-') : `price-${key}`;
  if (!isApiSource(sourceId)) view.openModule = sourceId;
  show();
  document.getElementById(`editor-${key}`).open = true;
  const fields = [document.getElementById(fieldName), document.getElementById(`compact-${fieldName}`)];
  fields.find((field) => field.getClientRects().length > 0).focus();
}

function openPriceEditor(section) {
  update({ ...state, activeLab: section === 'token' ? 'token' : 'agent' });
  const editor = document.getElementById(`${section}-prices`);
  editor.open = true;
  (editor.querySelector('[placeholder="Not listed"]') ?? editor.querySelector('input')).focus();
}

function closeModels() {
  const { field } = view.modelPicker;
  view.modelPicker = null;
  show();
  (document.getElementById(`${field}-model`) ?? document.getElementById('edit-session')).focus();
}

function replaceState(nextState, text) {
  drafts.clear();
  update(nextState, text, state);
}

function clearStack() {
  const previousState = state;
  const isDeleted = !isRemembered || deleteSavedState(window.localStorage);
  isRemembered = false;
  drafts.clear();
  Object.assign(view, { openModule: null, tracedSource: null, openScenario: null });
  update({ ...createState(), mode: state.mode, theme: state.theme }, isDeleted ? 'Your stack is cleared.' : 'Your stack is cleared, but the browser did not delete the saved copy.', previousState);
}

function openSimulation(nextState) {
  view.tracedSource = null;
  update(nextState);
  const opening = document.getElementById('opening');
  if (opening.getBoundingClientRect().top < 0) opening.scrollIntoView({ block: 'start', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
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
  'export-format': (format) => changeExport({ format, importProblem: null }),
  'report-title': (title) => changeExport({ title }),
  'report-paper': (paper) => changeExport({ paper }),
  'report-section': (isIncluded, target) => {
    const { sections, sectionIds } = view.exportCenter;
    changeExport({ sectionIds: sections.map(({ id }) => id).filter((id) => (id === target ? isIncluded : sectionIds.includes(id))) });
  },
  spreadsheet: (spreadsheetId) => changeExport({ spreadsheetId }),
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
  assign: (sourceId, target) => (sourceId === 'unneeded' ? skipStage(target) : update(assignSource(state, target, sourceId))),
  needed: (isNeeded, target) => update(changeNeed(state, target, isNeeded)),
  essential: (isEssential, target) => update({ ...state, essentials: isEssential ? [...state.essentials, target] : state.essentials.filter((stageId) => stageId !== target) }),
  budget: (budget) => update({ ...state, budget }),
  backup: (sourceId, target) => update(changeBackup(state, target, sourceId)),
  focus: (sourceId) => {
    view.tracedSource = sourceId === 'all' ? null : sourceId;
    show();
  },
  'custom-name': (name) => {
    view.customTool = { name, problem: null };
    show();
  },
  'custom-stage': changeCustomStage,
  'optimizer-rule': (isOn, target) => update({ ...state, optimizer: { ...state.optimizer, [target]: isOn } }),
  lock: (isLocked, target) => update(changeLock(state, target, isLocked)),
  'working-days': (workingDays) => update({ ...state, workingDays }),
  offer: (value, target) => update({ ...state, offer: { ...state.offer, [target]: value } }),
  'workflow-active': (isActive, target) => update(changeWorkflowStage(state, target, { isActive })),
  'workflow-tool': (runsOn, target) => update(changeWorkflowStage(state, target, { runsOn })),
  'workflow-size': (size, target) => update(changeWorkflowStage(state, target, { size })),
  'workflow-tasks': (tasks, target) => update(changeWorkflowStage(state, target, { tasks })),
  'route-stage': (isRouted, target) => update(changeRoutedStage(state, target, isRouted)),
  roi: (value, target) => update({ ...state, roi: { ...state.roi, [target]: value } }),
  team: (value, target) => update({ ...state, team: target === 'developers' ? resizeTeam(state.team, value) : { ...state.team, [target]: value } }),
  'team-api': (amount, target) => update(updateTeam(state, { apiSpending: { ...state.team.apiSpending, [target]: amount } })),
  'team-billing': (billing, target) => update(updateTeamPlan(state, target, { billing })),
  'team-seats': changeTeamSeats,
  'team-price': changeSeatPrice,
  'team-claim': (isClaimed, target) => update(changeTeamClaim(state, target, isClaimed)),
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
  'session-price': (price, target) => update(updateCustomPrice(state, state.session.modelId, target, price)),
  'token-price': (price, target) => update(updateCustomPrice(state, state.token.modelId, target, price)),
  'subagent-price': (price, target) => update(updateCustomPrice(state, state.session.subagentModelId, target, price)),
  'allowance-usage': (allowanceUsage) => update({ ...state, allowanceUsage: allowanceUsage ?? 0 }),
  'growth-percent': (growthPercent) => update({ ...state, growthPercent }),
  'scenario-plan': changeScenarioPlan,
  'scenario-add': (productId, target) => changeAddedPlan(target, productId, findEntryPlan(findProduct(productId)).id),
  'scenario-added': (planId, target) => changeAddedPlan(...target.split(':'), planId),
  'scenario-unavailable': (productId, target) => update(updateScenario(state, Number(target), { unavailableId: productId === 'none' ? null : productId })),
  'scenario-name': (name, target) => update(updateScenario(state, Number(target), { name })),
  'scenario-cache': (value, target) => changeScenarioSession(target, { isCached: value === 'same' ? null : value === 'true' }),
  'scenario-number': changeScenarioNumber,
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
  setNotice(isRemembered ? 'The browser did not delete the saved copy.' : 'The saved copy is deleted. Your stack stays open in this tab.');
  show();
}

function changeCustomStage(isUsed, target) {
  const [productId, stageId] = target.split(':');
  const { customStages } = state.subscriptions.find((subscription) => subscription.productId === productId);
  const otherStages = customStages.filter((usedId) => usedId !== stageId);
  update(updateSubscription(state, productId, { customStages: isUsed ? [...otherStages, stageId] : otherStages }));
}

function changeTeamSeats(count, target) {
  const [planId, seatId] = target.split(':');
  const { seats } = state.team.plans.find((entry) => entry.planId === planId);
  update(updateTeamPlan(state, planId, { seats: { ...seats, [seatId]: count } }));
}

function changeSeatPrice(price, target) {
  const [planId, seatId] = target.split(':');
  const { [seatId]: _previousPrice, ...otherPrices } = state.team.plans.find((entry) => entry.planId === planId).seatPrices;
  update(updateTeamPlan(state, planId, { seatPrices: price === null ? otherPrices : { ...otherPrices, [seatId]: price } }));
}

function changeAddedPlan(scenarioId, productId, planId) {
  const { [productId]: _previousPlan, ...otherPlans } = findScenario(scenarioId).addedPlans;
  update(updateScenario(state, Number(scenarioId), { addedPlans: planId === 'removed' ? otherPlans : { ...otherPlans, [productId]: planId } }));
}

const changeScenarioSession = (scenarioId, changes) => update(updateScenario(state, Number(scenarioId), { session: { ...findScenario(scenarioId).session, ...changes } }));

function changeScenarioNumber(value, target) {
  const [scenarioId, name] = target.split(':');
  if (name === 'developers') update(updateScenario(state, Number(scenarioId), { developers: value }));
  else changeScenarioSession(scenarioId, { [name]: value });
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
  if (event.target.id === 'export-dialog') closeExport();
});

application.addEventListener('cancel', (event) => {
  if (event.target.nodeName !== 'DIALOG') return;
  event.preventDefault();
  if (view.exportCenter) closeExport();
  else closeModels();
}, true);

window.addEventListener('resize', scaleReportPreview);

window.addEventListener('beforeunload', (event) => {
  if (hasUnsavedStack()) event.preventDefault();
});

application.addEventListener('input', ({ target }) => {
  const { field, limit, slider, target: fieldTarget } = target.dataset;
  if (target.id === 'model-search') {
    view.modelPicker.search = target.value;
    show();
  }
  if (target.dataset.import !== undefined) importFile(target);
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

function showConnections({ target, pointerType }) {
  const board = document.getElementById('board');
  if (!board || pointerType === 'touch') return;
  traceSource(board, target.closest('[data-trace]')?.dataset.trace ?? view.tracedSource);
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
  if (event.key === 'Enter' && event.target.id === 'custom-name') addOwnTool();
  const plot = event.target.closest('[data-chart]');
  if (plot && ARROW_STEPS[event.key]) {
    event.preventDefault();
    const text = showChartValue(plot, Number(plot.dataset.index ?? 0) + ARROW_STEPS[event.key]);
    plot.querySelector('[aria-live]').textContent = text;
  }
});

new ResizeObserver(() => connectBoard(findToday())).observe(application);

setNotice(saved.problem);
show();
