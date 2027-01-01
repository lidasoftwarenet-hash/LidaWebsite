import {
  DAY, RADAR_DAYS, applyDisplayNames, compareVersions, countVersionsBehind, decideUpdate, describeDistance, describeEvidence, describeReports,
  describeSignal, describeStatus, findAxisMaximum, findRadarRadius, findRecentIncidents, findSafeUrl, findTypicalReports, formatAge,
  formatDate, isWithinDay, normalizeVersion, readPreferences, savePreferences, shortenName, startVisit, summarizeTools, supportsVersions,
} from './radar-core.js?v=2';
import { TOOL_ICONS } from './tool-icons.js?v=1';

const IS_LOCAL = ['localhost', '127.0.0.1'].includes(location.hostname);
const API_BASE = IS_LOCAL ? '/api/ai-dev-radar' : 'https://lidabenzotracker.onrender.com/api/ai-dev-radar';
const CACHE_KEY = 'lida_ai_dev_radar_cache_v1';
const REQUEST_TIMEOUT = 45_000;
const SLOW_REQUEST = 6_000;
const REFRESH_AFTER = 10 * 60_000;
const TIMELINE_PAGES = 3;
const WEEK = 7 * DAY;
const ISSUE_PAGE = 8;
const HISTORY_PAGE = 15;
const LIST_SIZES = {
  health: { initial: 5, step: 10 },
  changes: { initial: 5, step: 10 },
  upgrades: { initial: 4, step: 10 },
};
const SVG_NAMESPACE = 'http://www.w3.org/2000/svg';
const ICON_PATHS = {
  good: 'M3.5 8.5l3 3 6-7',
  info: 'M8 4.5V8l2.5 1.5M8 1.8a6.2 6.2 0 1 0 0 12.4A6.2 6.2 0 0 0 8 1.8z',
  warning: 'M8 6v3M8 11.4v.1M8 2L1.7 13.3h12.6z',
  critical: 'M8 4.8v4M8 11v.1M5.4 1.8h5.2l3.6 3.6v5.2l-3.6 3.6H5.4l-3.6-3.6V5.4z',
  neutral: 'M4 8h8',
  changelog: 'M4 5h8M4 8h8M4 11h5',
};

const storage = { getItem: (key) => window.localStorage.getItem(key), setItem: (key, value) => window.localStorage.setItem(key, value) };
const find = (id) => document.getElementById(id);
const state = {
  preferences: startVisit(readPreferences(storage), Date.now()),
  tools: [], toolId: null, recentReleases: [], incidents: [], newRegressions: [], activity: {}, signalFilter: null, tooltipMark: null, loadedAt: 0,
  releases: new Map(), issueCursor: null, historyCursor: null, historyDay: null,
};
const currentRequest = new Map();

class RadarRequestError extends Error {
  constructor(code, options) {
    super(code, options);
    this.code = code;
  }
}

function create(tag, attributes = {}, ...children) {
  return build(document.createElement(tag), attributes, children);
}

function createShape(tag, attributes = {}, ...children) {
  return build(document.createElementNS(SVG_NAMESPACE, tag), attributes, children);
}

function build(element, attributes, children) {
  for (const [name, value] of Object.entries(attributes)) {
    if (value === null || value === undefined || value === false) continue;
    if (name.startsWith('on')) element.addEventListener(name.slice(2), value);
    else element.setAttribute(name, value === true ? '' : value);
  }
  element.append(...children.flat().filter((child) => child !== null && child !== undefined && child !== false));
  return element;
}

function replaceContent(container, ...children) {
  const focusedId = container.contains(document.activeElement) ? document.activeElement.id : '';
  container.replaceChildren(...children.flat().filter(Boolean));
  if (focusedId) find(focusedId)?.focus({ preventScroll: true });
}

const createIcon = (tone) => createShape('svg', { viewBox: '0 0 16 16', class: 'tone-icon', 'aria-hidden': 'true' },
  createShape('path', { d: ICON_PATHS[tone] }));

const createTone = ({ tone, label, detail }) => create('span', { class: `tone tone-${tone}`, title: detail }, createIcon(tone), label);

function createTime(value, prefix = '') {
  const date = new Date(value);
  const title = date.toLocaleString('en', { dateStyle: 'medium', timeStyle: 'short' });
  return create('time', { datetime: date.toISOString(), title }, prefix + formatAge(value, Date.now()));
}

function createDate(value, prefix = '') {
  const date = new Date(value);
  const title = date.toLocaleString('en-GB', { dateStyle: 'full', timeStyle: 'short' });
  return create('time', { datetime: date.toISOString(), title }, `${prefix}${formatDate(value)}, ${formatAge(value, Date.now())}`);
}

const createNewTag = (value) => isWithinDay(value, Date.now()) && create('span', { class: 'new-tag', title: 'Less than 24 hours old' }, 'New');

function createToolIcon(toolId) {
  const icon = TOOL_ICONS[toolId];
  const name = findToolName(toolId);
  return create('span', { class: 'tool-icon', 'aria-hidden': 'true' }, icon ? createIconShape(icon) : shortenName(name).slice(0, 2));
}

const createIconShape = ({ viewBox, paths }, attributes = {}) => createShape('svg', { viewBox, ...attributes },
  paths.map((path) => createShape('path', { d: path })));

function createExpandableList(list, items, createItem, { initial, step }, noun) {
  let shownCount = 0;
  const count = create('span', { class: 'muted' });
  const more = create('button', { type: 'button', class: 'button', onclick: () => {
    const firstNew = shownCount;
    show(shownCount + step);
    list.children[firstNew].querySelector('a, button')?.focus();
  } });
  const less = create('button', { type: 'button', class: 'button', onclick: () => {
    show(initial);
    more.focus();
  } }, 'Show less');
  const show = (requestedCount) => {
    const nextCount = Math.min(requestedCount, items.length);
    while (list.childElementCount > nextCount) list.lastElementChild.remove();
    list.append(...items.slice(list.childElementCount, nextCount).map(createItem));
    shownCount = nextCount;
    const remaining = items.length - shownCount;
    more.hidden = remaining === 0;
    more.textContent = `Show ${Math.min(step, remaining)} more`;
    less.hidden = shownCount <= initial;
    count.textContent = `${shownCount} of ${items.length} ${noun}`;
  };
  show(initial);
  return items.length > initial ? create('div', { class: 'list-controls' }, more, less, count) : null;
}

function createSourceLink(url, text, label) {
  const href = findSafeUrl(url);
  if (!href) return create('span', {}, text);
  return create('a', { href, target: '_blank', rel: 'noopener noreferrer', 'aria-label': label }, text);
}

async function request(path, parameters = {}) {
  const query = new URLSearchParams(Object.entries(parameters).filter(([, value]) => value !== '' && value !== null && value !== undefined));
  const url = `${API_BASE}${path}${query.size ? `?${query}` : ''}`;
  let response;
  let body;
  try {
    response = await fetch(url, { signal: AbortSignal.timeout(REQUEST_TIMEOUT) });
    body = await response.json();
  } catch (error) {
    throw new RadarRequestError(navigator.onLine === false ? 'OFFLINE' : 'UNREACHABLE', { cause: error });
  }
  if (!response.ok) throw new RadarRequestError(body?.code ?? 'UNREACHABLE');
  return body;
}

async function load(section, operation) {
  const marker = Symbol(section);
  currentRequest.set(section, marker);
  const result = await operation();
  return currentRequest.get(section) === marker ? result : null;
}

const describeError = ({ code }) => ({
  OFFLINE: 'You are offline.',
  RADAR_UNAVAILABLE: 'Radar data is not available right now.',
}[code] ?? 'The Radar service did not respond.');

const createFailure = (error, retry) => create('div', { class: 'message', role: 'alert' },
  create('p', {}, describeError(error)), create('button', { type: 'button', class: 'button', onclick: retry }, 'Try again'));

const createEmpty = (text) => create('p', { class: 'message' }, text);
const createLoading = (rows) => create('div', { class: 'skeleton', role: 'status', 'aria-label': 'Loading' },
  Array.from({ length: rows }, () => create('span')));

const findTool = (toolId) => state.tools.find(({ id }) => id === toolId);
const findToolName = (toolId) => findTool(toolId)?.name ?? toolId;
const isFollowed = (toolId) => state.preferences.followed.includes(toolId);

function updatePreferences(changes) {
  state.preferences = { ...state.preferences, ...changes };
  const isSaved = savePreferences(storage, state.preferences);
  find('storageWarning').hidden = isSaved;
}

function loadReleases(toolId) {
  if (!state.releases.has(toolId)) {
    const pending = request(`/tools/${toolId}/releases`, { limit: 100 });
    pending.catch(() => state.releases.delete(toolId));
    state.releases.set(toolId, pending);
  }
  return state.releases.get(toolId);
}

function applyTheme() {
  const { theme } = state.preferences;
  const isDark = theme === 'dark' || (theme === 'system' && matchMedia('(prefers-color-scheme: dark)').matches);
  document.documentElement.dataset.theme = isDark ? 'dark' : 'light';
  document.querySelector('meta[name="theme-color"]').content = isDark ? '#08080f' : '#f4f6fc';
}

function readCachedOverview() {
  try {
    const cached = JSON.parse(storage.getItem(CACHE_KEY));
    return Array.isArray(cached?.tools) && Number.isFinite(cached.savedAt) ? cached : null;
  } catch {
    return null;
  }
}

function cacheOverview(tools) {
  try {
    storage.setItem(CACHE_KEY, JSON.stringify({ tools, savedAt: Date.now() }));
  } catch {
    find('storageWarning').hidden = false;
  }
}

function showNotice(tone, text, canRetry = false) {
  const notice = find('notice');
  notice.hidden = false;
  notice.className = `notice notice-${tone}`;
  replaceContent(notice, create('span', {}, text),
    canRetry && create('button', { type: 'button', class: 'button', onclick: refresh }, 'Try again'));
}

async function refresh() {
  const refreshButton = find('refreshButton');
  refreshButton.disabled = true;
  if (!state.tools.length) showNotice('info', 'Loading Radar data…');
  const slowTimer = setTimeout(() => showNotice('info', 'The Radar service is starting. This can take up to a minute.'), SLOW_REQUEST);
  try {
    const { tools } = await request('/overview');
    state.tools = applyDisplayNames(tools);
    state.releases.clear();
    state.loadedAt = Date.now();
    cacheOverview(tools);
    showFreshness();
    renderAll();
  } catch (error) {
    showOverviewFailure(error);
  } finally {
    clearTimeout(slowTimer);
    refreshButton.disabled = false;
  }
}

function showFreshness() {
  const sources = state.tools.flatMap((tool) => tool.sources);
  const staleCount = state.tools.filter((tool) => tool.sources.some(({ isStale }) => isStale)).length;
  const newest = Math.max(...sources.map(({ lastSuccessAt }) => (lastSuccessAt ? Date.parse(lastSuccessAt) : 0)));
  replaceContent(find('freshness'), newest > 0 ? createTime(newest, 'Sources checked ') : 'Sources not checked yet');
  if (staleCount > 0) {
    showNotice('warning', `Some data may be out of date. Radar has not recently checked every source for ${staleCount} of ${state.tools.length} tools.`);
  } else {
    find('notice').hidden = true;
  }
}

function showOverviewFailure(error) {
  const cached = state.tools.length ? null : readCachedOverview();
  if (cached) {
    state.tools = applyDisplayNames(cached.tools);
    renderAll();
  }
  if (state.tools.length) {
    const age = formatAge(cached?.savedAt ?? state.loadedAt, Date.now());
    showNotice('warning', `${describeError(error)} Showing data saved ${age}.`, true);
    return;
  }
  find('workspace').hidden = true;
  find('sectionNav').hidden = true;
  const explanation = error.code === 'RADAR_UNAVAILABLE' ? ' Collection may not have started yet, so there is nothing to show.' : ' Check your connection, then try again.';
  showNotice('critical', describeError(error) + explanation, true);
}

function renderAll() {
  find('workspace').hidden = false;
  find('sectionNav').hidden = false;
  if (!findTool(state.toolId)) state.toolId = findTool(state.preferences.followed[0])?.id ?? state.tools[0].id;
  renderTracker();
  renderStack();
  renderTool();
  renderHistoryTools();
  loadHistory(true);
  loadActivity();
}

const isCovered = (count) => `${count} of ${state.tools.length} tools`;

function renderSummary() {
  const now = Date.now();
  const summary = summarizeTools(state.tools);
  const isLoaded = (name) => state.activity[name] === 'loaded';
  const countReleases = (period) => state.recentReleases.filter(({ occurredAt }) => now - Date.parse(occurredAt) < period).length;
  const pastIncidents = findRecentIncidents(state.incidents, now - WEEK).length;
  const describeActivity = (name, text) => (isLoaded(name) ? text : state.activity[name] === 'failed' ? 'History could not be loaded' : 'Loading…');
  const { releases, regressions, incidents } = summary;
  replaceContent(find('summary'),
    createSummaryCard({ label: 'Tools monitored', value: summary.toolCount, coveredCount: summary.versionedCount,
      coverage: `${isCovered(summary.versionedCount)} publish versions`, detail: `${summary.issueTrackerCount} have a public issue tracker` }),
    createSummaryCard({ label: 'Stable releases, last 7 days', value: isLoaded('releases') ? countReleases(WEEK) : null,
      coveredCount: releases.coveredCount, coverage: `Collected for ${isCovered(releases.coveredCount)}`, isStale: releases.isStale,
      detail: describeActivity('releases', `${countReleases(DAY)} in the last 24 hours`) }),
    createSummaryCard({ label: 'Regression reports, latest versions', value: regressions.coveredCount ? regressions.total : null,
      coveredCount: regressions.coveredCount, coverage: `Counted for ${isCovered(regressions.coveredCount)}`, isStale: regressions.isStale,
      detail: regressions.coveredCount ? 'Reported within 7 days of release' : 'No tool has regression counts' }),
    createSummaryCard({ label: 'Service incidents now', value: incidents.coveredCount ? incidents.total : null,
      coveredCount: incidents.coveredCount, coverage: `Status known for ${isCovered(incidents.coveredCount)}`, isStale: incidents.isStale,
      detail: incidents.coveredCount ? describeActivity('incidents', `${pastIncidents} in the last 7 days`) : 'No official status was collected' }));
}

function createSummaryCard({ label, value, coverage, coveredCount, detail, isStale = false }) {
  return create('div', { class: 'summary-card' },
    create('dt', {}, label),
    create('dd', { class: 'summary-value' }, value === null ? create('span', { class: 'summary-missing' }, 'No data') : String(value)),
    create('dd', { class: 'summary-detail' }, detail),
    create('dd', { class: 'summary-coverage' },
      create('span', { class: 'coverage-meter', 'aria-hidden': 'true' },
        state.tools.map((tool, index) => create('i', { class: index < coveredCount ? 'is-covered' : '' }))),
      coverage, isStale && ' (some data is old)'));
}

function renderLastDay() {
  const now = Date.now();
  const releases = state.recentReleases.filter(({ occurredAt }) => isWithinDay(occurredAt, now));
  const incidents = findRecentIncidents(state.incidents, now - DAY);
  const regressions = state.newRegressions.filter(({ count }) => count > 0);
  const items = [
    ...incidents.map((entry) => create('li', {}, createToolIcon(entry.toolId), create('strong', {}, findToolName(entry.toolId)),
      createTone(describeStatus(entry.status)), create('span', { class: 'muted' }, entry.endedAt ? createDate(entry.endedAt, 'ended ') : 'ongoing'))),
    ...releases.map((entry) => create('li', {}, createToolIcon(entry.toolId), create('strong', {}, findToolName(entry.toolId)),
      createSourceLink(entry.sourceUrl, entry.version ?? entry.title), create('span', { class: 'muted' }, createDate(entry.occurredAt)))),
    ...regressions.map(({ toolId, count, isLowerBound }) => create('li', {}, createToolIcon(toolId), create('strong', {}, findToolName(toolId)),
      create('button', { type: 'button', class: 'link-button', onclick: () => showRegressions(toolId) },
        `${isLowerBound ? 'at least ' : ''}${count} new regression ${count === 1 ? 'report' : 'reports'}`))),
  ];
  const parts = Object.values(state.activity);
  const isLoading = parts.includes('loading');
  const hasFailed = parts.includes('failed');
  const trackedCount = state.newRegressions.length;
  replaceContent(find('lastDay'),
    items.length > 0 && create('ul', { class: 'day-list' }, items),
    !items.length && create('p', {}, isLoading ? 'Checking the last 24 hours…' : hasFailed ? 'Recent changes are incomplete.'
      : 'No stable release, service incident or new regression report was found.'),
    !isLoading && create('p', { class: 'muted' }, hasFailed ? 'Some recent changes could not be loaded. Use Refresh to try again.'
      : `Incidents cover ${isCovered(summarizeTools(state.tools).incidents.coveredCount)}, regression reports cover ${isCovered(trackedCount)}.`));
}

function showRegressions(toolId) {
  find('issueKind').value = 'regression';
  selectTool(toolId);
  find('known-issues').scrollIntoView();
  find('issueKind').focus({ preventScroll: true });
}

function loadActivity() {
  state.activity = { releases: 'loading', incidents: 'loading', regressions: 'loading' };
  renderActivity();
  loadRecentReleases();
  loadIncidents();
  loadNewRegressions();
}

function finishActivity(name, status) {
  state.activity[name] = status;
  renderActivity();
}

function renderActivity() {
  renderSummary();
  renderLastDay();
}

async function loadIncidents() {
  try {
    const page = await load('incidents', () => request('/timeline', { type: 'service_status', limit: 100 }));
    if (page === null) return;
    state.incidents = page.items;
    finishActivity('incidents', 'loaded');
  } catch {
    finishActivity('incidents', 'failed');
  }
}

async function loadNewRegressions() {
  const toolIds = state.tools.filter(({ signal }) => typeof signal.regressionReports === 'number').map(({ id }) => id);
  const since = Date.now() - DAY;
  try {
    const counts = await load('regressions', () => Promise.all(toolIds.map(async (toolId) => ({ toolId, ...await countNewIssues(toolId, { kind: 'regression' }, 'createdAt', since) }))));
    if (counts === null) return;
    state.newRegressions = counts;
    finishActivity('regressions', 'loaded');
  } catch {
    finishActivity('regressions', 'failed');
  }
}

async function countNewIssues(toolId, filters, field, since) {
  const { items, nextCursor } = await request(`/tools/${toolId}/issues`, { ...filters, limit: 100 });
  const count = items.filter((issue) => Date.parse(issue[field]) > since).length;
  return { count, isLowerBound: nextCursor !== null && Date.parse(items.at(-1).updatedAt) > since };
}

function selectTool(toolId, { shouldScroll = false } = {}) {
  state.toolId = toolId;
  renderTool();
  for (const element of document.querySelectorAll('[data-tool]')) element.classList.toggle('is-selected', element.dataset.tool === toolId);
  if (!shouldScroll) return;
  find('tool').scrollIntoView();
  find('toolTitle').focus({ preventScroll: true });
}

function toggleFollowed(toolId) {
  const { followed } = state.preferences;
  updatePreferences({ followed: isFollowed(toolId) ? followed.filter((id) => id !== toolId) : [...followed, toolId] });
  renderTracker();
  renderStack();
  renderChanges();
}

function renderTracker() {
  replaceContent(find('trackerList'), state.tools.map((tool) => {
    const { latestRelease: latest } = tool;
    const status = tool.serviceStatus && describeStatus(tool.serviceStatus.status);
    const hasStaleSource = tool.sources.some(({ isStale }) => isStale);
    return create('li', { class: `tracker-row${tool.id === state.toolId ? ' is-selected' : ''}`, 'data-tool': tool.id, ...createHoverEvents(tool.id) },
      create('button', { type: 'button', class: 'tracker-tool', onclick: () => selectTool(tool.id, { shouldScroll: true }) },
        createToolIcon(tool.id),
        create('span', { class: 'tracker-title' }, create('span', { class: 'tracker-name' }, tool.name),
          create('span', { class: latest?.version ? 'version' : 'tracker-entry' }, latest ? latest.version ?? latest.title : 'No release yet'))),
      create('div', { class: 'tracker-facts' },
        supportsVersions(tool) ? createTone(describeSignal(tool.signal.code)) : create('span', { class: 'muted' }, 'Changelog only'),
        create('span', { class: 'muted' }, latest && createDate(latest.publishedAt), latest && createNewTag(latest.publishedAt))),
      create('div', { class: 'tracker-service' },
        status ? createTone(status) : create('span', { class: 'muted' }, 'No status source'),
        hasStaleSource && create('span', { class: 'muted' }, 'Data may be old')),
      create('button', { type: 'button', class: 'follow', id: `follow-${tool.id}`, 'aria-pressed': String(isFollowed(tool.id)),
        'aria-label': `Keep ${tool.name} in my stack`, title: isFollowed(tool.id) ? 'In my stack' : 'Add to my stack',
        onclick: () => toggleFollowed(tool.id) },
      createShape('svg', { viewBox: '0 0 20 20', 'aria-hidden': 'true' },
        createShape('path', { d: 'M10 2.4l2.3 4.8 5.2.7-3.8 3.6.9 5.2L10 14.2l-4.6 2.5.9-5.2L2.5 7.9l5.2-.7z' }))));
  }));
  renderRadar();
  renderLegend();
}

const CHANGELOG_ONLY = 'changelog_only';
const findSignalKey = (tool) => (supportsVersions(tool) ? tool.signal.code : CHANGELOG_ONLY);

function renderLegend() {
  const keys = [...new Set(state.tools.map(findSignalKey))];
  if (!keys.includes(state.signalFilter)) state.signalFilter = null;
  replaceContent(find('radarLegend'), keys.map((key) => {
    const signal = key === CHANGELOG_ONLY ? { tone: 'neutral', label: 'Changelog only', detail: 'No versions to compare.' } : describeSignal(key);
    return create('button', { type: 'button', id: `legend-${key}`, class: `legend-item tone-${signal.tone}`, 'aria-pressed': String(state.signalFilter === key),
      title: signal.detail, onclick: () => {
        state.signalFilter = state.signalFilter === key ? null : key;
        renderLegend();
      } },
    create('span', { class: 'legend-mark' }, createIcon(key === CHANGELOG_ONLY ? 'changelog' : signal.tone)), signal.label,
    create('span', { class: 'legend-count' }, String(state.tools.filter((tool) => findSignalKey(tool) === key).length)));
  }));
  applySignalFilter();
}

function applySignalFilter() {
  for (const element of document.querySelectorAll('#releases [data-tool]')) {
    const isHidden = state.signalFilter !== null && findSignalKey(findTool(element.dataset.tool)) !== state.signalFilter;
    element.classList.toggle('is-dimmed', isHidden);
  }
}

function createHoverEvents(toolId) {
  const mark = (isHovered) => () => {
    for (const element of document.querySelectorAll('#releases [data-tool]')) {
      element.classList.toggle('is-hovered', isHovered && element.dataset.tool === toolId);
    }
  };
  return { onpointerenter: mark(true), onpointerleave: mark(false) };
}

const RADAR = { center: 380, middle: 292, radius: 232 };
const RADAR_RINGS = [[1, '24 h'], [7, '7 days'], [RADAR_DAYS, '30 days']];
const DOT_SPREAD = [0, 0.09, -0.09, 0.18, -0.18];

function findPoint(angle, distance) {
  return [RADAR.center + Math.cos(angle) * distance, RADAR.middle + Math.sin(angle) * distance];
}

const findAngle = (index) => -Math.PI / 2 + (index * 2 * Math.PI) / state.tools.length;

function createWedge(index, toolId) {
  const half = Math.PI / state.tools.length;
  const [startX, startY] = findPoint(findAngle(index) - half, RADAR.radius);
  const [endX, endY] = findPoint(findAngle(index) + half, RADAR.radius);
  return createShape('path', { class: `radar-wedge${toolId === state.toolId ? ' is-selected' : ''}`, 'data-tool': toolId,
    d: `M${RADAR.center} ${RADAR.middle}L${startX} ${startY}A${RADAR.radius} ${RADAR.radius} 0 0 1 ${endX} ${endY}Z`,
    onclick: () => selectTool(toolId), ...createHoverEvents(toolId) });
}

function renderRadar() {
  const now = Date.now();
  const findRingRadius = (days) => findRadarRadius(new Date(now - days * DAY).toISOString(), now) * RADAR.radius;
  const rings = RADAR_RINGS.map(([days]) => createShape('circle', { class: `radar-ring${days === 1 ? ' radar-today' : ''}`,
    cx: RADAR.center, cy: RADAR.middle, r: findRingRadius(days) }));
  const scale = RADAR_RINGS.map(([days, label]) => {
    const [x, y] = findPoint(findAngle(0) - Math.PI / state.tools.length, findRingRadius(days));
    return createShape('text', { class: 'radar-scale', x, y: y + 5, 'text-anchor': 'middle' }, label);
  });
  const spokes = state.tools.map((tool, index) => {
    const [x, y] = findPoint(findAngle(index), RADAR.radius);
    return createShape('line', { class: 'radar-spoke', x1: RADAR.center, y1: RADAR.middle, x2: x, y2: y });
  });
  replaceContent(find('radarChart'),
    state.tools.map((tool, index) => createWedge(index, tool.id)), rings, spokes,
    state.tools.map((tool, index) => createRadarLabel(tool, index)),
    createShape('circle', { class: 'radar-core', cx: RADAR.center, cy: RADAR.middle, r: 4 }),
    state.tools.flatMap((tool, index) => createEarlierDots(tool, index, now)),
    scale,
    state.tools.map((tool, index) => createLatestBlip(tool, index, now)));
  applySignalFilter();
}

function createRadarLabel(tool, index) {
  const angle = findAngle(index);
  const horizontal = Math.cos(angle);
  const isCentered = Math.abs(horizontal) < 0.1;
  const [iconX, iconY] = findPoint(angle, RADAR.radius + 24);
  const icon = TOOL_ICONS[tool.id];
  const textX = isCentered ? iconX + 22 : iconX + Math.sign(horizontal) * 22;
  return createShape('g', { class: 'radar-label', 'data-tool': tool.id },
    icon ? createIconShape(icon, { class: 'radar-icon', x: iconX - 13, y: iconY - 13, width: 26, height: 26 })
      : createShape('text', { class: 'radar-monogram', x: iconX, y: iconY + 6, 'text-anchor': 'middle' }, shortenName(tool.name).slice(0, 2)),
    createShape('text', { x: textX, y: iconY + 6, 'text-anchor': isCentered || horizontal > 0 ? 'start' : 'end' }, shortenName(tool.name)));
}

function createEarlierDots(tool, index, now) {
  return state.recentReleases
    .filter((entry) => entry.toolId === tool.id && now - Date.parse(entry.occurredAt) < RADAR_DAYS * DAY)
    .filter(({ version }) => version !== tool.latestRelease?.version && Boolean(version) === supportsVersions(tool))
    .map((entry, order) => {
      const [x, y] = findPoint(findAngle(index) + DOT_SPREAD[order % DOT_SPREAD.length], findRadarRadius(entry.occurredAt, now) * RADAR.radius);
      return createShape('circle', { class: 'radar-dot', 'data-tool': tool.id, cx: x, cy: y, r: 4.5, onclick: () => selectTool(tool.id),
        ...createTooltipEvents(() => [create('strong', {}, `${tool.name} ${entry.version ?? ''}`), create('span', {}, 'Earlier release'), createDate(entry.occurredAt)]) });
    });
}

function createLatestBlip(tool, index, now) {
  const { latestRelease: latest } = tool;
  if (!latest) return null;
  const isVersioned = supportsVersions(tool);
  const signal = describeSignal(tool.signal.code);
  const [x, y] = findPoint(findAngle(index), findRadarRadius(latest.publishedAt, now) * RADAR.radius);
  const select = () => selectTool(tool.id);
  const title = latest.version ?? latest.title;
  const label = isVersioned ? signal.label : 'Changelog only';
  return createShape('g', { class: `radar-blip tone-${signal.tone}`, 'data-tool': tool.id, tabindex: 0, role: 'button',
    'aria-label': `${tool.name} ${title}, released ${formatDate(latest.publishedAt)}, ${formatAge(latest.publishedAt, now)}. ${label}.`,
    onclick: select,
    onkeydown: (event) => {
      if (event.key !== 'Enter' && event.key !== ' ') return;
      event.preventDefault();
      select();
    },
    ...createTooltipEvents(() => [create('strong', {}, `${tool.name} ${latest.version ?? ''}`), createDate(latest.publishedAt),
      isVersioned ? createTone(signal) : create('span', {}, latest.title),
      isVersioned && create('span', {}, signal.detail),
      typeof tool.signal.regressionReports === 'number' && create('span', {}, describeReports(tool.signal)),
      create('span', { class: 'muted' }, 'Select to inspect this tool')]) },
  createShape('circle', { class: 'radar-target', cx: x, cy: y, r: 24 }),
  createShape('circle', { class: 'radar-halo', cx: x, cy: y, r: 20 }),
  createShape('circle', { class: 'radar-point', cx: x, cy: y, r: 13 }),
  createShape('svg', { class: 'radar-glyph', viewBox: '0 0 16 16', x: x - 8, y: y - 8, width: 16, height: 16 },
    createShape('path', { d: ICON_PATHS[isVersioned ? signal.tone : 'changelog'] })));
}

function createTooltipEvents(createContent) {
  const show = ({ currentTarget }) => {
    state.tooltipMark = currentTarget;
    replaceContent(find('tooltip'), ...createContent());
    placeTooltip();
  };
  const hide = () => {
    state.tooltipMark = null;
    placeTooltip();
  };
  return { onpointerenter: show, onpointerleave: hide, onfocus: show, onblur: hide };
}

function placeTooltip() {
  const tooltip = find('tooltip');
  const mark = state.tooltipMark;
  tooltip.hidden = !mark?.isConnected;
  if (tooltip.hidden) return;
  const { left: markLeft, width: markWidth, top, bottom } = mark.getBoundingClientRect();
  const { width, height } = tooltip.getBoundingClientRect();
  const left = Math.min(Math.max(8, markLeft + markWidth / 2 - width / 2), document.documentElement.clientWidth - width - 8);
  const isBelow = top - height - 8 < document.querySelector('site-nav-v2').getBoundingClientRect().bottom;
  tooltip.style.transform = `translate(${left}px, ${isBelow ? bottom + 8 : top - height - 8}px)`;
}

async function loadRecentReleases() {
  const oldest = Math.min(Date.now() - RADAR_DAYS * DAY, findBaseline());
  try {
    const entries = await load('recent', async () => {
      const collected = [];
      let cursor = null;
      for (let page = 0; page < TIMELINE_PAGES; page++) {
        const result = await request('/timeline', { type: 'release', limit: 100, cursor });
        collected.push(...result.items);
        cursor = result.nextCursor;
        if (cursor === null || Date.parse(collected.at(-1).occurredAt) < oldest) break;
      }
      return collected;
    });
    if (entries === null) return;
    state.recentReleases = entries;
    finishActivity('releases', 'loaded');
    renderRadar();
    renderChanges();
  } catch (error) {
    finishActivity('releases', 'failed');
    replaceContent(find('changes'), createFailure(error, loadRecentReleases));
  }
}

const findBaseline = () => state.preferences.baselineAt ?? Date.now() - WEEK;

async function renderChanges() {
  const { baselineAt, followed } = state.preferences;
  const baseline = findBaseline();
  find('changesTitle').textContent = baselineAt === null ? 'New in the last 7 days' : 'New since your last visit';
  const knownFollowed = followed.filter(findTool);
  const releases = state.recentReleases.filter(({ toolId, occurredAt }) =>
    Date.parse(occurredAt) > baseline && (!knownFollowed.length || knownFollowed.includes(toolId)));
  const reports = create('p', { class: 'muted' }, knownFollowed.length ? 'Checking regressions and fixes…'
    : 'Add tools to your stack to also see new regression reports and fixes here.');
  const list = create('ul', { class: 'row-list' });
  const controls = createExpandableList(list, releases, createReleaseRow, LIST_SIZES.changes, 'releases');
  replaceContent(find('changes'),
    baselineAt !== null && create('p', { class: 'muted' }, createDate(baselineAt, 'You were last here on ')),
    releases.length ? list : createEmpty(`No new stable releases${knownFollowed.length ? ' for your stack' : ''}.`),
    controls,
    reports);
  if (knownFollowed.length) await showNewReports(reports, knownFollowed, baseline);
}

function createReleaseRow(entry) {
  return create('li', {}, createToolIcon(entry.toolId),
    create('span', { class: 'row-title' }, create('strong', {}, findToolName(entry.toolId)), ' ', createSourceLink(entry.sourceUrl, entry.version ?? entry.title)),
    create('span', { class: 'muted' }, createDate(entry.occurredAt), createNewTag(entry.occurredAt)));
}

async function showNewReports(container, toolIds, baseline) {
  const trackedIds = toolIds.filter((toolId) => findTool(toolId).coverage.issues === 'public_tracker');
  if (!trackedIds.length) {
    container.textContent = 'Issue reports are not available for the tools in your stack.';
    return;
  }
  try {
    const results = await load('changes', () => Promise.all(trackedIds.map(async (toolId) => {
      const [regressions, fixes] = await Promise.all([
        countNewIssues(toolId, { kind: 'regression' }, 'createdAt', baseline),
        countNewIssues(toolId, { evidenceLevel: 'fixed' }, 'updatedAt', baseline),
      ]);
      return { regressions, fixes };
    })));
    if (results === null) return;
    const describeTotal = (field) => (results.some((result) => result[field].isLowerBound) ? 'at least ' : '')
      + results.reduce((sum, result) => sum + result[field].count, 0);
    container.textContent = `New regression reports in your stack: ${describeTotal('regressions')}. Updated issues with a referenced fix: ${describeTotal('fixes')}.`;
  } catch (error) {
    container.textContent = `Regression reports and fixes could not be loaded. ${describeError(error)}`;
  }
}

function saveInstalledVersion(toolId, value) {
  const version = normalizeVersion(value);
  if (value.trim() && version === null) return false;
  const { [toolId]: previous, ...installed } = state.preferences.installed;
  updatePreferences({ installed: version ? { ...installed, [toolId]: version } : installed });
  renderStack();
  renderUpdateCheck();
  return true;
}

function createVersionInput(tool, id) {
  const error = create('span', { class: 'field-error', id: `${id}-error`, hidden: true }, 'Use a version such as 1.2.3.');
  const input = create('input', { id, type: 'text', class: 'version', placeholder: tool.latestRelease?.version ?? '1.2.3', maxlength: 80,
    autocomplete: 'off', spellcheck: 'false', list: `versions-${tool.id}`, 'aria-label': `Installed ${tool.name} version`, 'aria-describedby': error.id,
    onchange: () => {
      const isValid = saveInstalledVersion(tool.id, input.value);
      input.setAttribute('aria-invalid', String(!isValid));
      error.hidden = isValid;
    } });
  input.value = state.preferences.installed[tool.id] ?? '';
  return create('span', { class: 'version-field' }, input, error);
}

function renderStack() {
  const followed = state.preferences.followed.map(findTool).filter(Boolean);
  const available = state.tools.filter(({ id }) => !isFollowed(id));
  const addTool = available.length > 0 && create('select', { id: 'addTool', 'aria-label': 'Add a tool to my stack',
    onchange: ({ target }) => toggleFollowed(target.value) },
  create('option', { value: '' }, 'Add a tool'), available.map(({ id, name }) => create('option', { value: id }, name)));
  replaceContent(find('stackAdd'), addTool);
  if (!followed.length) {
    replaceContent(find('stack'), create('p', { class: 'message' },
      'Add the tools you use, then enter your versions. Radar shows how far behind you are and whether to update. This stays in your browser.'));
    return;
  }
  replaceContent(find('stack'), create('ul', { class: 'stack-list' }, followed.map((tool) => {
    const distance = create('span', { class: 'muted' });
    const verdict = create('span', {});
    showStackVerdict(tool, distance, verdict);
    return create('li', {},
      create('button', { type: 'button', class: 'stack-name', onclick: () => selectTool(tool.id, { shouldScroll: true }) }, createToolIcon(tool.id), tool.name),
      supportsVersions(tool) ? createVersionInput(tool, `installed-${tool.id}`) : create('span', { class: 'muted' }, 'No version to compare'),
      create('div', { class: 'stack-verdict' }, verdict, distance),
      create('button', { type: 'button', class: 'remove', 'aria-label': `Remove ${tool.name} from my stack`, title: 'Remove',
        onclick: () => toggleFollowed(tool.id) }, '×'));
  })));
}

async function showStackVerdict(tool, distanceElement, verdictElement) {
  const installed = state.preferences.installed[tool.id] ?? null;
  const show = (releases) => {
    const { tone, title, reasons } = decideUpdate({ tool, installed, releases, now: Date.now() });
    verdictElement.replaceChildren(createTone({ tone, label: title, detail: reasons[0] }));
  };
  show([]);
  distanceElement.textContent = tool.latestRelease?.version ? `Latest is ${tool.latestRelease.version}` : '';
  if (installed === null || !supportsVersions(tool)) return;
  try {
    const { items } = await loadReleases(tool.id);
    const distance = countVersionsBehind(installed, items);
    if (distance.count > 0) distanceElement.textContent = describeDistance(distance);
    show(items);
  } catch (error) {
    distanceElement.textContent = `Distance unavailable. ${describeError(error)}`;
  }
}

function renderTool() {
  const tool = findTool(state.toolId);
  replaceContent(find('toolPicker'), state.tools.map(({ id, name }) => create('label', {},
    create('input', { type: 'radio', name: 'tool', id: `pick-${id}`, value: id, checked: id === tool.id, onchange: () => selectTool(id) }),
    create('span', {}, createToolIcon(id), name))));
  replaceContent(find('toolTitle'), createToolIcon(tool.id), create('span', {}, tool.name));
  const sourceUrl = findSafeUrl(tool.serviceStatus?.sourceUrl);
  const status = tool.serviceStatus && describeStatus(tool.serviceStatus.status);
  replaceContent(find('toolFacts'),
    tool.notice && create('p', { class: 'muted' }, tool.notice),
    create('p', { class: 'muted' }, 'Service status: ', status ? createTone(status) : 'not available from a verified source',
      status && sourceUrl && [' · ', createSourceLink(sourceUrl, 'Status page')]));
  renderUpdateCheck();
  renderHealth();
  renderIssueFilters();
  loadIssues(true);
}

async function renderUpdateCheck() {
  const tool = findTool(state.toolId);
  const installed = state.preferences.installed[tool.id] ?? null;
  const latest = tool.latestRelease;
  const verdict = create('div', { class: 'verdict', 'aria-live': 'polite' });
  const evidence = create('dl', { class: 'evidence' });
  const failure = create('div', {});
  const show = (releases) => {
    const { tone, title, action, reasons } = decideUpdate({ tool, installed, releases, now: Date.now() });
    verdict.className = `verdict verdict-${tone}`;
    verdict.replaceChildren(create('p', { class: 'verdict-title' }, createIcon(tone), title), create('p', { class: 'verdict-action' }, action),
      ...reasons.map((reason) => create('p', {}, reason)));
    evidence.replaceChildren(...createEvidence(tool, installed, releases));
  };
  show([]);
  find('upgradePanel').hidden = true;
  replaceContent(find('updateCheck'),
    supportsVersions(tool) && create('div', { class: 'field-row' }, create('span', {}, 'Your version'), createVersionInput(tool, 'checkedVersion'),
      installed === null && create('span', { class: 'muted' }, 'Enter it to compare with the latest')),
    verdict, evidence, failure);
  if (!supportsVersions(tool) || !latest) {
    currentRequest.delete('update');
    return;
  }
  try {
    const result = await load('update', () => loadReleases(tool.id));
    if (result === null) return;
    replaceContent(find('versionLists'), create('datalist', { id: `versions-${tool.id}` },
      result.items.filter(({ version }) => version).map(({ version }) => create('option', { value: version }))));
    show(result.items);
    if (installed !== null) await showUpgrade(tool, installed, result);
  } catch (error) {
    replaceContent(failure, createFailure(error, renderUpdateCheck));
  }
}

function createEvidence(tool, installed, releases) {
  const { latestRelease: latest, signal } = tool;
  if (!latest) return [];
  const addRow = (label, ...content) => create('div', {}, create('dt', {}, label), create('dd', {}, ...content.filter(Boolean)));
  const latestRow = addRow(supportsVersions(tool) ? 'Latest stable' : 'Latest entry',
    createSourceLink(latest.sourceUrl, latest.version ?? latest.title, supportsVersions(tool) ? `Release notes for ${latest.version}` : undefined),
    create('span', { class: 'muted' }, createDate(latest.publishedAt), createNewTag(latest.publishedAt)));
  if (!supportsVersions(tool)) return [latestRow];

  const installedRelease = releases.find(({ version }) => version === installed);
  const typical = findTypicalReports(latest.version, releases);
  const vendorStable = tool.channels.stable;
  return [
    latestRow,
    installed !== null && installed !== latest.version && addRow('Your version', installed,
      installedRelease ? create('span', { class: 'muted' }, createDate(installedRelease.publishedAt))
        : releases.length > 0 && create('span', { class: 'muted' }, 'Not in the collected releases'),
      installedRelease?.signal && create('span', { class: 'muted' }, describeSignal(installedRelease.signal.code).label)),
    addRow('Regression reports', signal.regressionReports === null ? 'No data' : String(signal.regressionReports),
      typical && create('span', { class: 'muted' }, `Typical: ${typical.median} (median of ${typical.versionCount} earlier versions)`)),
    addRow('Other bug reports', signal.bugReports === null ? 'No data' : String(signal.bugReports),
      signal.bugReports !== null && create('span', { class: 'muted' }, 'Reported within 7 days of release')),
    vendorStable && vendorStable !== latest.version && addRow('npm “stable” channel', vendorStable,
      create('span', { class: 'muted' }, 'The version this project marks as stable')),
  ].filter(Boolean);
}

async function showUpgrade(tool, installed, releases) {
  if (compareVersions(installed, tool.latestRelease.version) >= 0) return;
  const container = find('upgrade');
  const showPanel = (...content) => {
    find('upgradeTitle').textContent = `From ${installed} to ${tool.latestRelease.version}: ${describeDistance(countVersionsBehind(installed, releases.items)).toLowerCase()}`;
    replaceContent(container, ...content);
    find('upgradePanel').hidden = false;
  };
  let comparison;
  try {
    comparison = await load('compare', () => request(`/tools/${tool.id}/compare`, { from: installed, to: tool.latestRelease.version }));
  } catch (error) {
    if (error.code !== 'VERSION_NOT_FOUND') throw error;
    showPanel(createEmpty(`Radar has no record of version ${installed}, so it cannot list the changes.`));
    return;
  }
  if (comparison === null || tool.id !== state.toolId) return;
  const { newerStableReleases, referencedFixes } = comparison;
  const releaseList = create('ul', { class: 'row-list' });
  const fixList = create('ul', { class: 'row-list' });
  const releaseControls = createExpandableList(releaseList, newerStableReleases, createUpgradeRow, LIST_SIZES.upgrades, 'releases');
  const fixControls = createExpandableList(fixList, referencedFixes ?? [], createFixRow, LIST_SIZES.upgrades, 'issues');
  showPanel(
    create('div', {}, create('h4', {}, 'Releases you would get'), releaseList, releaseControls),
    create('div', {}, create('h4', {}, 'Issues named as fixed'),
      referencedFixes?.length ? [fixList, fixControls].filter(Boolean) : createEmpty(referencedFixes === null
        ? 'Issue data is not available for this tool.' : 'No tracked issue is named as fixed in these release notes.')));
}

const createUpgradeRow = (release) => create('li', {},
  create('span', { class: 'row-title version' }, createSourceLink(release.sourceUrl, release.version, `${release.version} release notes`)),
  create('span', { class: 'muted' }, createDate(release.publishedAt), createNewTag(release.publishedAt)),
  release.signal && createTone(describeSignal(release.signal.code)));

const createFixRow = (issue) => create('li', {}, create('span', { class: 'row-title' }, createSourceLink(issue.sourceUrl, issue.title)),
  create('span', { class: 'muted' }, describeEvidence(issue)));

async function renderHealth() {
  const tool = findTool(state.toolId);
  const container = find('health');
  if (!supportsVersions(tool)) {
    currentRequest.delete('health');
    replaceContent(container, createEmpty('This tool publishes a changelog without versions, so there is no version health to show.'));
    return;
  }
  replaceContent(container, createLoading(6));
  try {
    const result = await load('health', () => loadReleases(tool.id));
    if (result === null) return;
    const releases = result.items.filter(({ version }) => version);
    replaceContent(container, releases.length ? createHealthTable(releases) : createEmpty('No stable versions have been collected yet.'));
  } catch (error) {
    replaceContent(container, createFailure(error, renderHealth));
  }
}

function createHealthTable(releases) {
  const findTotal = ({ signal }) => (signal?.bugReports ?? 0) + (signal?.regressionReports ?? 0);
  const maximum = findAxisMaximum(releases.map(findTotal));
  const hasRegressions = releases.some(({ signal }) => typeof signal?.regressionReports === 'number');
  const rows = create('tbody', {});
  const createRow = (release) => create('tr', {},
    create('th', { scope: 'row' }, createSourceLink(release.sourceUrl, release.version),
      create('span', { class: 'muted' }, createDate(release.publishedAt), createNewTag(release.publishedAt))),
    create('td', {}, createReportBar(release, maximum)),
    create('td', {}, release.signal ? createTone(describeSignal(release.signal.code)) : create('span', { class: 'muted' }, 'Not evaluated')));
  const controls = createExpandableList(rows, releases, createRow, LIST_SIZES.health, 'versions');
  return create('div', {},
    create('div', { class: 'legend' },
      hasRegressions && create('span', {}, create('i', { class: 'swatch series-regression' }), 'Regressions'),
      create('span', {}, create('i', { class: 'swatch series-bug' }), 'Other bugs')),
    create('table', { class: 'health-table' },
      create('thead', {}, create('tr', {}, ['Version', 'Reports in first 7 days', 'Signal'].map((text) => create('th', { scope: 'col' }, text)))), rows),
    controls,
    !hasRegressions && create('p', { class: 'muted health-note' }, 'Radar has no regression counts for this tool, so it cannot tell whether reports are unusual.'));
}

function createReportBar({ version, signal }, maximum) {
  const bugs = signal?.bugReports ?? null;
  const regressions = signal?.regressionReports ?? null;
  if (bugs === null && regressions === null) return create('span', { class: 'muted' }, 'No data');
  const describe = (count, text) => (count === null ? `${text}: no data` : `${text}: ${count}`);
  const segment = (count, name) => count > 0 && create('i', { class: `segment ${name}`, style: `width:${(count / maximum) * 100}%` });
  return create('div', { class: 'report-bar', ...createTooltipEvents(() => [create('strong', {}, version),
    create('span', {}, describe(regressions, 'Regressions')), create('span', {}, describe(bugs, 'Other bugs'))]) },
  create('span', { class: 'track' }, segment(regressions, 'series-regression'), segment(bugs, 'series-bug')),
  create('span', { class: 'total' }, String((bugs ?? 0) + (regressions ?? 0))),
  create('span', { class: 'visually-hidden' }, `${describe(regressions, 'Regressions')}, ${describe(bugs, 'other bugs')}`));
}

async function renderIssueFilters() {
  const tool = findTool(state.toolId);
  const hasIssues = tool.coverage.issues === 'public_tracker';
  find('issueFilters').hidden = !hasIssues;
  const versionFilter = find('issueVersion');
  versionFilter.replaceChildren(create('option', { value: '' }, 'Any version'));
  if (!hasIssues || !supportsVersions(tool)) return;
  try {
    const result = await load('issueVersions', () => loadReleases(tool.id));
    if (result === null) return;
    versionFilter.append(...result.items.filter(({ version }) => version).slice(0, 40).map(({ version }) => create('option', { value: version }, version)));
  } catch {
    versionFilter.replaceChildren(create('option', { value: '' }, 'Versions unavailable'));
  }
}

async function loadIssues(isFirstPage) {
  const tool = findTool(state.toolId);
  const list = find('issues');
  const moreButton = find('moreIssues');
  if (isFirstPage) {
    state.issueCursor = null;
    moreButton.hidden = true;
    replaceContent(list, createLoading(5));
  }
  if (tool.coverage.issues !== 'public_tracker') {
    currentRequest.delete('issues');
    replaceContent(list, createEmpty('Issue reports are not available for this tool from a permitted public source. This does not mean that it has no problems.'));
    return;
  }
  moreButton.disabled = true;
  try {
    const page = await load('issues', () => request(`/tools/${tool.id}/issues`, {
      kind: find('issueKind').value, state: find('issueState').value, evidenceLevel: find('issueEvidence').value,
      version: find('issueVersion').value, limit: ISSUE_PAGE, cursor: state.issueCursor,
    }));
    if (page === null) return;
    state.issueCursor = page.nextCursor;
    const rows = page.items.map(createIssueRow);
    if (!isFirstPage) list.append(...rows);
    else replaceContent(list, rows.length ? rows : createEmpty('No collected reports match these filters.'));
    moreButton.hidden = page.nextCursor === null;
  } catch (error) {
    if (isFirstPage) replaceContent(list, createFailure(error, () => loadIssues(true)));
    else showNotice('warning', `More issues could not be loaded. ${describeError(error)}`);
  } finally {
    moreButton.disabled = false;
  }
}

function createIssueRow(issue) {
  const facts = [
    `#${issue.number}`, issue.state === 'open' ? 'Open' : 'Closed', issue.isDuplicate && 'Duplicate', describeEvidence(issue),
    issue.affectedVersion && `Affects ${issue.affectedVersion}`, issue.lastWorkingVersion && `Last worked in ${issue.lastWorkingVersion}`,
  ].filter(Boolean);
  return create('article', { class: 'issue' },
    create('span', { class: `kind kind-${issue.kind === 'regression' ? 'regression' : 'bug'}` }, issue.kind === 'regression' ? 'Regression' : 'Bug'),
    create('div', {}, create('h4', {}, createSourceLink(issue.sourceUrl, issue.title)),
      create('p', { class: 'muted' }, `${facts.join(' · ')} · `, createDate(issue.createdAt, 'Reported '), createNewTag(issue.createdAt))));
}

function renderHistoryTools() {
  const filter = find('historyTool');
  const selected = filter.value;
  filter.replaceChildren(create('option', { value: '' }, 'All tools'), ...state.tools.map(({ id, name }) => create('option', { value: id }, name)));
  filter.value = findTool(selected) ? selected : '';
}

async function loadHistory(isFirstPage) {
  const list = find('history');
  const moreButton = find('moreHistory');
  if (isFirstPage) {
    Object.assign(state, { historyCursor: null, historyDay: null });
    moreButton.hidden = true;
    replaceContent(list, createLoading(6));
  }
  moreButton.disabled = true;
  try {
    const page = await load('history', () => request('/timeline', {
      tool: find('historyTool').value, type: find('historyType').value,
      includePrerelease: state.preferences.includePrerelease ? 'true' : '', limit: HISTORY_PAGE, cursor: state.historyCursor,
    }));
    if (page === null) return;
    if (isFirstPage) list.replaceChildren();
    state.historyCursor = page.nextCursor;
    for (const entry of page.items) appendHistoryEntry(list, entry);
    if (!list.childElementCount) list.append(createEmpty('Nothing has been recorded for these filters.'));
    moreButton.hidden = page.nextCursor === null;
  } catch (error) {
    if (isFirstPage) replaceContent(list, createFailure(error, () => loadHistory(true)));
    else showNotice('warning', `More history could not be loaded. ${describeError(error)}`);
  } finally {
    moreButton.disabled = false;
  }
}

function appendHistoryEntry(list, entry) {
  const day = new Date(entry.occurredAt).toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' });
  if (day !== state.historyDay) {
    state.historyDay = day;
    list.append(create('section', { class: 'history-day' }, create('h3', {}, day), create('ul', { class: 'row-list' })));
  }
  const isRelease = entry.type === 'release';
  const status = isRelease ? null : describeStatus(entry.status);
  const title = entry.version ?? entry.title;
  list.lastElementChild.lastElementChild.append(create('li', {}, createToolIcon(entry.toolId),
    create('span', { class: 'row-title' }, create('strong', {}, findToolName(entry.toolId)), ' ',
      createSourceLink(entry.sourceUrl, title, `${findToolName(entry.toolId)} ${title}`), entry.isPrerelease && create('span', { class: 'muted' }, ' Pre-release')),
    status && createTone(status),
    create('span', { class: 'muted' }, isRelease ? createTime(entry.occurredAt) : entry.endedAt ? createDate(entry.endedAt, 'Ended ') : 'Ongoing',
      createNewTag(entry.occurredAt))));
}

function connectControls() {
  const prerelease = find('historyPrerelease');
  prerelease.checked = state.preferences.includePrerelease;
  prerelease.addEventListener('change', () => {
    updatePreferences({ includePrerelease: prerelease.checked });
    loadHistory(true);
  });
  for (const input of document.querySelectorAll('input[name="theme"]')) {
    input.checked = input.value === state.preferences.theme;
    input.addEventListener('change', () => {
      updatePreferences({ theme: input.value });
      applyTheme();
    });
  }
  for (const id of ['issueKind', 'issueState', 'issueEvidence', 'issueVersion']) find(id).addEventListener('change', () => loadIssues(true));
  for (const id of ['historyTool', 'historyType']) find(id).addEventListener('change', () => loadHistory(true));
  find('moreIssues').addEventListener('click', () => loadIssues(false));
  find('moreHistory').addEventListener('click', () => loadHistory(false));
  find('refreshButton').addEventListener('click', refresh);
  matchMedia('(prefers-color-scheme: dark)').addEventListener('change', applyTheme);
  window.addEventListener('scroll', placeTooltip, { passive: true });
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden && Date.now() - state.loadedAt > REFRESH_AFTER) refresh();
  });
}

find('localNotice').hidden = !IS_LOCAL;
updatePreferences({});
applyTheme();
connectControls();
refresh();
