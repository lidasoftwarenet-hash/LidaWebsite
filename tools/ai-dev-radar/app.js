import {
  DAY, RADAR_DAYS, compareVersions, countVersionsBehind, decideUpdate, describeDistance, describeEvidence, describeSignal,
  describeStatus, findAxisMaximum, findRadarRadius, findSafeUrl, formatAge, normalizeVersion, readPreferences,
  savePreferences, startVisit, supportsVersions,
} from './radar-core.js?v=1';

const IS_LOCAL = ['localhost', '127.0.0.1'].includes(location.hostname);
const API_BASE = IS_LOCAL ? '/api/ai-dev-radar' : 'https://lidabenzotracker.onrender.com/api/ai-dev-radar';
const CACHE_KEY = 'lida_ai_dev_radar_cache_v1';
const REQUEST_TIMEOUT = 45_000;
const SLOW_REQUEST = 6_000;
const REFRESH_AFTER = 10 * 60_000;
const TIMELINE_PAGES = 3;
const HEALTH_VERSIONS = 10;
const LISTED_CHANGES = 6;
const LISTED_UPGRADES = 8;
const SVG_NAMESPACE = 'http://www.w3.org/2000/svg';
const ICON_PATHS = {
  good: 'M3.5 8.5l3 3 6-7',
  info: 'M8 4.5V8l2.5 1.5M8 1.8a6.2 6.2 0 1 0 0 12.4A6.2 6.2 0 0 0 8 1.8z',
  warning: 'M8 6v3M8 11.4v.1M8 2L1.7 13.3h12.6z',
  critical: 'M8 4.8v4M8 11v.1M5.4 1.8h5.2l3.6 3.6v5.2l-3.6 3.6H5.4l-3.6-3.6V5.4z',
  neutral: 'M4 8h8',
};

const storage = { getItem: (key) => window.localStorage.getItem(key), setItem: (key, value) => window.localStorage.setItem(key, value) };
const find = (id) => document.getElementById(id);
const state = {
  preferences: startVisit(readPreferences(storage), Date.now()),
  tools: [], toolId: null, recentReleases: [], loadedAt: 0,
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
const shortenName = (name) => name.replace(/^(?:OpenAI|GitHub|Google) | (?:Code|CLI)$/g, '');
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
    state.tools = tools;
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
    state.tools = cached.tools;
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
  loadRecentReleases();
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
    return create('li', { class: `tracker-row${tool.id === state.toolId ? ' is-selected' : ''}`, 'data-tool': tool.id },
      create('button', { type: 'button', class: 'tracker-tool', onclick: () => selectTool(tool.id, { shouldScroll: true }) },
        create('span', { class: 'tracker-name' }, tool.name),
        create('span', { class: latest?.version ? 'version' : 'tracker-entry' }, latest ? latest.version ?? latest.title : 'No release yet')),
      create('div', { class: 'tracker-facts' },
        supportsVersions(tool) ? createTone(describeSignal(tool.signal.code)) : create('span', { class: 'muted' }, 'Changelog only'),
        create('span', { class: 'muted' }, latest && createTime(latest.publishedAt), status && ` · Service: ${status.label.toLowerCase()}`,
          hasStaleSource && ' · Data may be old')),
      create('button', { type: 'button', class: 'follow', id: `follow-${tool.id}`, 'aria-pressed': String(isFollowed(tool.id)),
        'aria-label': `Keep ${tool.name} in my stack`, title: isFollowed(tool.id) ? 'In my stack' : 'Add to my stack',
        onclick: () => toggleFollowed(tool.id) },
      createShape('svg', { viewBox: '0 0 20 20', 'aria-hidden': 'true' },
        createShape('path', { d: 'M10 2.4l2.3 4.8 5.2.7-3.8 3.6.9 5.2L10 14.2l-4.6 2.5.9-5.2L2.5 7.9l5.2-.7z' }))));
  }));
  renderRadar();
}

const RADAR = { center: 320, middle: 290, radius: 215 };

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
    onclick: () => selectTool(toolId) });
}

function renderRadar() {
  const now = Date.now();
  const ringAngle = findAngle(0) - Math.PI / state.tools.length;
  const rings = [1, 7, RADAR_DAYS].map((days) => {
    const radius = findRadarRadius(new Date(now - days * DAY).toISOString(), now) * RADAR.radius;
    const [x, y] = findPoint(ringAngle, radius);
    return [createShape('circle', { class: 'radar-ring', cx: RADAR.center, cy: RADAR.middle, r: radius }),
      createShape('text', { class: 'radar-scale', x, y: y - 5, 'text-anchor': 'middle' }, `${days}d`)];
  });
  const spokes = state.tools.map((tool, index) => {
    const angle = findAngle(index);
    const [x, y] = findPoint(angle, RADAR.radius);
    const [labelX, labelY] = findPoint(angle, RADAR.radius + 20);
    const horizontal = Math.cos(angle);
    return [createShape('line', { class: 'radar-spoke', x1: RADAR.center, y1: RADAR.middle, x2: x, y2: y }),
      createShape('text', { class: 'radar-label', x: labelX, y: labelY + 5,
        'text-anchor': Math.abs(horizontal) < 0.1 ? 'middle' : horizontal > 0 ? 'start' : 'end' }, shortenName(tool.name))];
  });
  replaceContent(find('radarChart'),
    state.tools.map((tool, index) => createWedge(index, tool.id)), rings.flat(), spokes.flat(),
    createShape('circle', { class: 'radar-core', cx: RADAR.center, cy: RADAR.middle, r: 4 }),
    state.tools.flatMap((tool, index) => createEarlierDots(tool, index, now)),
    state.tools.map((tool, index) => createLatestBlip(tool, index, now)));
}

function createEarlierDots(tool, index, now) {
  return state.recentReleases
    .filter((entry) => entry.toolId === tool.id && now - Date.parse(entry.occurredAt) < RADAR_DAYS * DAY)
    .filter(({ version }) => version !== tool.latestRelease?.version && Boolean(version) === supportsVersions(tool))
    .map((entry) => {
      const [x, y] = findPoint(findAngle(index), findRadarRadius(entry.occurredAt, now) * RADAR.radius);
      return createShape('circle', { class: 'radar-dot', cx: x, cy: y, r: 4.5,
        ...createTooltipEvents(() => [create('strong', {}, `${tool.name} ${entry.version ?? ''}`), createTime(entry.occurredAt, 'Released ')]) });
    });
}

function createLatestBlip(tool, index, now) {
  const { latestRelease: latest } = tool;
  if (!latest) return null;
  const signal = describeSignal(tool.signal.code);
  const [x, y] = findPoint(findAngle(index), findRadarRadius(latest.publishedAt, now) * RADAR.radius);
  const select = () => selectTool(tool.id);
  const title = latest.version ?? latest.title;
  return createShape('g', { class: `radar-blip tone-${signal.tone}`, tabindex: 0, role: 'button',
    'aria-label': `${tool.name} ${title}, released ${formatAge(latest.publishedAt, now)}. ${signal.label}.`,
    onclick: select,
    onkeydown: (event) => {
      if (event.key !== 'Enter' && event.key !== ' ') return;
      event.preventDefault();
      select();
    },
    ...createTooltipEvents(() => [create('strong', {}, `${tool.name} ${latest.version ?? ''}`), createTime(latest.publishedAt, 'Released '),
      create('span', {}, supportsVersions(tool) ? signal.label : latest.title)]) },
  createShape('circle', { class: 'radar-target', cx: x, cy: y, r: 22 }),
  createShape('circle', { class: 'radar-halo', cx: x, cy: y, r: 16 }),
  createShape('circle', { class: 'radar-point', cx: x, cy: y, r: 8.5 }));
}

function createTooltipEvents(createContent) {
  const show = ({ currentTarget }) => {
    const tooltip = find('tooltip');
    replaceContent(tooltip, createContent());
    tooltip.hidden = false;
    const mark = currentTarget.getBoundingClientRect();
    const { width, height } = tooltip.getBoundingClientRect();
    const left = Math.min(Math.max(8, mark.left + mark.width / 2 - width / 2), document.documentElement.clientWidth - width - 8);
    tooltip.style.transform = `translate(${left}px, ${Math.max(8, mark.top - height - 6)}px)`;
  };
  const hide = () => { find('tooltip').hidden = true; };
  return { onpointerenter: show, onpointerleave: hide, onfocus: show, onblur: hide };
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
    renderRadar();
    renderChanges();
  } catch (error) {
    replaceContent(find('changes'), createFailure(error, loadRecentReleases));
  }
}

const findBaseline = () => state.preferences.baselineAt ?? Date.now() - 7 * DAY;

async function renderChanges() {
  const { baselineAt, followed } = state.preferences;
  const baseline = findBaseline();
  find('changesTitle').textContent = baselineAt === null ? 'New in the last 7 days' : 'New since your last visit';
  const knownFollowed = followed.filter(findTool);
  const releases = state.recentReleases.filter(({ toolId, occurredAt }) =>
    Date.parse(occurredAt) > baseline && (!knownFollowed.length || knownFollowed.includes(toolId)));
  const reports = create('p', { class: 'muted' }, knownFollowed.length ? 'Checking regressions and fixes…'
    : 'Add tools to your stack to also see new regression reports and fixes here.');
  replaceContent(find('changes'),
    baselineAt !== null && create('p', { class: 'muted' }, createTime(baselineAt, 'You were last here ')),
    releases.length
      ? create('ul', { class: 'plain-list' }, releases.slice(0, LISTED_CHANGES).map((entry) => create('li', {},
        create('span', {}, `${findToolName(entry.toolId)} `, createSourceLink(entry.sourceUrl, entry.version ?? entry.title)),
        create('span', { class: 'muted' }, createTime(entry.occurredAt)))))
      : createEmpty(`No new stable releases${knownFollowed.length ? ' for your stack' : ''}.`),
    releases.length > LISTED_CHANGES && create('p', { class: 'muted' }, `and ${releases.length - LISTED_CHANGES} more in the release history`),
    reports);
  if (knownFollowed.length) await showNewReports(reports, knownFollowed, baseline);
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
        request(`/tools/${toolId}/issues`, { kind: 'regression', limit: 100 }),
        request(`/tools/${toolId}/issues`, { evidenceLevel: 'fixed', limit: 100 }),
      ]);
      return {
        regressions: regressions.items.filter(({ createdAt }) => Date.parse(createdAt) > baseline).length,
        fixes: fixes.items.filter(({ updatedAt }) => Date.parse(updatedAt) > baseline).length,
      };
    })));
    if (results === null) return;
    const total = (field) => results.reduce((sum, result) => sum + result[field], 0);
    container.textContent = `${total('regressions')} new regression reports and ${total('fixes')} updated issues with a referenced fix in your stack.`;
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
      'Choose the tools you use and enter your versions. Radar then shows how far behind you are. This stays in your browser.'));
    return;
  }
  replaceContent(find('stack'), create('ul', { class: 'stack-list' }, followed.map((tool) => {
    const distance = create('span', { class: 'muted' });
    const verdict = create('span', {});
    showStackVerdict(tool, distance, verdict);
    return create('li', {},
      create('button', { type: 'button', class: 'stack-name', onclick: () => selectTool(tool.id, { shouldScroll: true }) }, tool.name),
      supportsVersions(tool) ? createVersionInput(tool, `installed-${tool.id}`) : create('span', { class: 'muted' }, 'No version to compare'),
      create('div', { class: 'stack-verdict' }, verdict, distance),
      create('button', { type: 'button', class: 'remove', 'aria-label': `Remove ${tool.name} from my stack`, title: 'Remove',
        onclick: () => toggleFollowed(tool.id) }, '×'));
  })));
}

async function showStackVerdict(tool, distanceElement, verdictElement) {
  const installed = state.preferences.installed[tool.id] ?? null;
  const show = (installedSignal) => {
    const { tone, title, reasons } = decideUpdate({ tool, installed, installedSignal, now: Date.now() });
    verdictElement.replaceChildren(createTone({ tone, label: title, detail: reasons[0] }));
  };
  show(null);
  distanceElement.textContent = tool.latestRelease?.version ? `Latest is ${tool.latestRelease.version}` : '';
  if (installed === null || !supportsVersions(tool)) return;
  try {
    const { items } = await loadReleases(tool.id);
    const distance = countVersionsBehind(installed, items);
    if (distance.count > 0) distanceElement.textContent = describeDistance(distance);
    show(items.find(({ version }) => version === installed)?.signal?.code ?? null);
  } catch (error) {
    distanceElement.textContent = `Distance unavailable. ${describeError(error)}`;
  }
}

function renderTool() {
  const tool = findTool(state.toolId);
  replaceContent(find('toolPicker'), state.tools.map(({ id, name }) => create('label', {},
    create('input', { type: 'radio', name: 'tool', id: `pick-${id}`, value: id, checked: id === tool.id, onchange: () => selectTool(id) }),
    create('span', {}, name))));
  find('toolTitle').textContent = tool.name;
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
  const verdict = create('div', { class: 'verdict', 'aria-live': 'polite' });
  const upgrade = create('div', { class: 'upgrade' });
  const showVerdict = (installedSignal) => {
    const { tone, title, reasons } = decideUpdate({ tool, installed, installedSignal, now: Date.now() });
    verdict.className = `verdict verdict-${tone}`;
    verdict.replaceChildren(create('p', { class: 'verdict-title' }, createIcon(tone), title), ...reasons.map((reason) => create('p', {}, reason)));
  };
  showVerdict(null);
  const latest = tool.latestRelease;
  replaceContent(find('updateCheck'),
    supportsVersions(tool) && create('div', { class: 'field-row' }, create('span', {}, 'Your version'), createVersionInput(tool, 'checkedVersion')),
    verdict,
    latest && create('p', {}, createSourceLink(latest.sourceUrl, supportsVersions(tool) ? `Release notes for ${latest.version}` : latest.title)),
    upgrade);
  if (!supportsVersions(tool) || !latest) return;
  try {
    const result = await load('update', () => loadReleases(tool.id));
    if (result === null) return;
    replaceContent(find('versionLists'), create('datalist', { id: `versions-${tool.id}` },
      result.items.filter(({ version }) => version).map(({ version }) => create('option', { value: version }))));
    if (installed === null) return;
    const installedRelease = result.items.find(({ version }) => version === installed);
    showVerdict(installedRelease?.signal?.code ?? null);
    await showUpgrade(tool, installed, result, upgrade);
  } catch (error) {
    replaceContent(upgrade, createFailure(error, renderUpdateCheck));
  }
}

async function showUpgrade(tool, installed, releases, container) {
  if (compareVersions(installed, tool.latestRelease.version) >= 0) return;
  const distance = describeDistance(countVersionsBehind(installed, releases.items));
  let comparison;
  try {
    comparison = await load('compare', () => request(`/tools/${tool.id}/compare`, { from: installed, to: tool.latestRelease.version }));
  } catch (error) {
    if (error.code !== 'VERSION_NOT_FOUND') throw error;
    replaceContent(container, create('h4', {}, distance), createEmpty(`Radar has no record of version ${installed}, so it cannot list the changes.`));
    return;
  }
  if (comparison === null) return;
  const { newerStableReleases: newer, referencedFixes: fixes } = comparison;
  replaceContent(container, create('h4', {}, distance),
    create('ul', { class: 'plain-list' }, newer.slice(0, LISTED_UPGRADES).map((release) => create('li', {},
      createSourceLink(release.sourceUrl, release.version, `${release.version} release notes`),
      release.signal && createTone(describeSignal(release.signal.code))))),
    newer.length > LISTED_UPGRADES && create('p', { class: 'muted' }, `and ${newer.length - LISTED_UPGRADES} earlier releases`),
    create('p', { class: 'muted' }, describeFixes(fixes)),
    fixes?.length > 0 && create('ul', { class: 'plain-list' }, fixes.slice(0, LISTED_UPGRADES).map((issue) => create('li', {},
      createSourceLink(issue.sourceUrl, issue.title), create('span', { class: 'muted' }, describeEvidence(issue))))));
}

function describeFixes(fixes) {
  if (fixes === null) return 'Issue data is not available for this tool.';
  if (!fixes.length) return 'No tracked issue is named as fixed in these release notes.';
  return `${fixes.length} tracked ${fixes.length === 1 ? 'issue is' : 'issues are'} named as fixed in these release notes:`;
}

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
    const releases = result.items.filter(({ version }) => version).slice(0, HEALTH_VERSIONS);
    replaceContent(container, releases.length ? createHealthTable(releases) : createEmpty('No stable versions have been collected yet.'));
  } catch (error) {
    replaceContent(container, createFailure(error, renderHealth));
  }
}

function createHealthTable(releases) {
  const findTotal = ({ signal }) => (signal?.bugReports ?? 0) + (signal?.regressionReports ?? 0);
  const maximum = findAxisMaximum(releases.map(findTotal));
  const hasRegressions = releases.some(({ signal }) => typeof signal?.regressionReports === 'number');
  const legend = create('div', { class: 'legend' },
    hasRegressions && create('span', {}, create('i', { class: 'swatch series-regression' }), 'Regressions'),
    create('span', {}, create('i', { class: 'swatch series-bug' }), 'Other bugs'));
  return create('div', {}, legend, create('table', { class: 'health-table' },
    create('thead', {}, create('tr', {}, ['Version', 'Reports in first 7 days', 'Signal'].map((text) => create('th', { scope: 'col' }, text)))),
    create('tbody', {}, releases.map((release) => create('tr', {},
      create('th', { scope: 'row' }, createSourceLink(release.sourceUrl, release.version), create('span', { class: 'muted' }, createTime(release.publishedAt))),
      create('td', {}, createReportBar(release, maximum)),
      create('td', {}, release.signal ? createTone(describeSignal(release.signal.code)) : create('span', { class: 'muted' }, 'Not evaluated')))))),
  !hasRegressions && create('p', { class: 'muted' }, 'This project does not label regressions, so Radar cannot tell whether reports are unusual.'));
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
      version: find('issueVersion').value, limit: 15, cursor: state.issueCursor,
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
      create('p', { class: 'muted' }, `${facts.join(' · ')} · `, createTime(issue.createdAt, 'Reported '))));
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
      includePrerelease: state.preferences.includePrerelease ? 'true' : '', limit: 20, cursor: state.historyCursor,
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
  const day = new Date(entry.occurredAt).toLocaleDateString('en', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' });
  if (day !== state.historyDay) {
    state.historyDay = day;
    list.append(create('section', { class: 'history-day' }, create('h3', {}, day), create('ul', { class: 'plain-list' })));
  }
  const isRelease = entry.type === 'release';
  const status = isRelease ? null : describeStatus(entry.status);
  const title = entry.version ?? entry.title;
  list.lastElementChild.lastElementChild.append(create('li', {},
    create('span', {}, create('strong', {}, findToolName(entry.toolId)), ' ', createSourceLink(entry.sourceUrl, title, `${findToolName(entry.toolId)} ${title}`),
      entry.isPrerelease && create('span', { class: 'muted' }, ' Pre-release')),
    isRelease ? create('span', { class: 'muted' }, createTime(entry.occurredAt))
      : create('span', { class: 'history-status' }, createTone(status), entry.endedAt ? createTime(entry.endedAt, 'Ended ') : 'Ongoing')));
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
  window.addEventListener('scroll', () => { find('tooltip').hidden = true; }, { passive: true });
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden && Date.now() - state.loadedAt > REFRESH_AFTER) refresh();
  });
}

find('localNotice').hidden = !IS_LOCAL;
updatePreferences({});
applyTheme();
connectControls();
refresh();
