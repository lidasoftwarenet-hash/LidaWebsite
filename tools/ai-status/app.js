/* ══════════════════════════════════════════════════════
   LOGO FALLBACK HANDLER
══════════════════════════════════════════════════════ */
function handleLogoError(img) {
  if (img.dataset.fb) {
    img.style.display = 'none';
    if (img.nextElementSibling) img.nextElementSibling.style.display = 'block';
  } else {
    img.dataset.fb = '1';
    img.src = 'https://www.google.com/s2/favicons?domain=' + img.dataset.domain + '&sz=64';
  }
}

/* ══════════════════════════════════════════════════════
   PROVIDER CONFIGURATION  (metadata only ,  no direct fetching)
══════════════════════════════════════════════════════ */
const PROVIDERS = [
  {
    id: 'openai', backendId: 'openai',
    name: 'OpenAI', models: 'GPT-6.3 · GPT-6.2 · GPT-6.1',
    icon: '⚡', siSlug: 'openai', logoDomain: 'openai.com',
    iconBg: 'rgba(16,163,127,0.12)', color: '#10a37f',
    statusPage: 'https://status.openai.com',
    apiKeyUrl: 'https://platform.openai.com/api-keys',
    ttftEstimate: '380',
    contextWindow: '1M',
    freeTier: 'limited',
    tagline: 'The frontier benchmark. GPT-6.3 Astra leads in reasoning, coding, audio, and video understanding.',
    features: ['Vision', 'Function Calling', 'Web Search', 'Audio', 'Code Interpreter'],
  },
  {
    id: 'anthropic', backendId: 'anthropic',
    name: 'Anthropic', models: 'Claude Fable 5.2 · Opus 5.6 · Haiku 5.5',
    icon: '🔶', siSlug: 'anthropic', logoDomain: 'anthropic.com',
    iconBg: 'rgba(217,119,6,0.12)', color: '#d97706',
    statusPage: 'https://status.claude.com',
    apiKeyUrl: 'https://console.anthropic.com/',
    ttftEstimate: '510',
    contextWindow: '1M',
    freeTier: 'limited',
    tagline: 'Gold standard for long documents, agentic coding, and safety-first AI. Fable 5.2 leads in extended thinking.',
    features: ['Computer Use', 'Extended Thinking', 'Vision', 'Function Calling', 'Agents'],
  },
  {
    id: 'google', backendId: 'gemini',
    name: 'Gemini', models: 'Gemini 4 Carbon · 4 Neon · 3.8 Flash',
    icon: '🌐', siSlug: 'googlegemini', logoDomain: 'gemini.google.com',
    iconBg: 'rgba(66,133,244,0.12)', color: '#4285f4',
    statusPage: 'https://status.cloud.google.com',
    apiKeyUrl: 'https://aistudio.google.com/app/apikey',
    ttftEstimate: '290',
    contextWindow: '1M',
    freeTier: true,
    tagline: 'Gemini 4 Carbon leads in long-context AI with native video, audio, and PDF support. Best free tier.',
    features: ['1M Context', 'Google Search', 'Vision', 'Video', 'Audio', 'PDF'],
  },
  {
    id: 'mistral', backendId: 'mistral',
    name: 'Mistral AI', models: 'Mistral Large 4 · Small 4 · 5 Flash',
    icon: '🌊', siSlug: 'mistralai', logoDomain: 'mistral.ai',
    iconBg: 'rgba(249,115,22,0.12)', color: '#f97316',
    statusPage: 'https://status.mistral.ai',
    apiKeyUrl: 'https://console.mistral.ai/',
    ttftEstimate: '370',
    contextWindow: '1M',
    freeTier: true,
    tagline: 'European privacy-first AI. Large 4 brings 1M context, vision, and image support with open-weight roots.',
    features: ['Open Weights', 'Function Calling', 'Vision', 'Image (Large 4)', '1M Context'],
  },
  {
    id: 'groq', backendId: 'groq',
    name: 'Groq', models: 'GPT-OSS 120B · GPT-OSS 20B',
    icon: '🚀', siSlug: 'groq', logoDomain: 'groq.com',
    iconBg: 'rgba(124,58,237,0.12)', color: '#7c3aed',
    statusPage: 'https://groqstatus.com',
    apiKeyUrl: 'https://console.groq.com/',
    ttftEstimate: '75',
    contextWindow: '128K',
    freeTier: true,
    tagline: 'LPU hardware delivers 500–1000 tokens/sec throughput. Hosts GPT-OSS open-weight models at record speeds.',
    features: ['Ultra-Fast LPU', 'Open Models', 'Function Calling', 'Reasoning'],
  },
  {
    id: 'deepseek', backendId: 'deepseek',
    name: 'DeepSeek', models: 'V4.1-Flash · V4-Pro',
    icon: '🔵', siSlug: 'deepseek', logoDomain: 'deepseek.com',
    iconBg: 'rgba(37,99,235,0.12)', color: '#2563eb',
    statusPage: 'https://status.deepseek.com',
    apiKeyUrl: 'https://platform.deepseek.com/',
    ttftEstimate: '610',
    contextWindow: '1M',
    freeTier: true,
    tagline: 'Best cost-per-token with 1M context. V4.1-Flash adds image support; V4-Pro leads in reasoning tasks.',
    features: ['Reasoning', 'Low Cost', 'Open Weights', 'Vision (Flash)', '1M Context'],
  },
  {
    id: 'perplexity', backendId: 'perplexity',
    name: 'Perplexity', models: 'Sonar Pro · Deep Research',
    icon: '🔍', siSlug: 'perplexity', logoDomain: 'perplexity.ai',
    iconBg: 'rgba(32,178,170,0.12)', color: '#20b2aa',
    statusPage: 'https://status.perplexity.com',
    apiKeyUrl: 'https://www.perplexity.ai/settings/api',
    ttftEstimate: '460',
    contextWindow: '300K',
    freeTier: true,
    tagline: 'Real-time web search built into every response. Deep Research enables multi-step online queries.',
    features: ['Real-time Search', 'Citations', 'Deep Research', 'Online Mode'],
  },
  {
    id: 'xai', backendId: 'xai',
    name: 'xAI (Grok)', models: 'Grok 4.7 · Grok 4.6 · Grok 4.5',
    icon: '✕', siSlug: 'xai', logoDomain: 'x.ai',
    iconBg: 'rgba(255,255,255,0.06)', color: '#e2e8f0',
    statusPage: 'https://status.x.ai',
    apiKeyUrl: 'https://console.x.ai/',
    ttftEstimate: '490',
    contextWindow: '500K',
    freeTier: false,
    tagline: 'Live X/Twitter data access. Grok 4.7 leads in coding and agents with long-context reasoning.',
    features: ['X/Twitter Data', 'Vision', 'Reasoning', 'Live Web', 'Agents'],
  },
  {
    id: 'cohere', backendId: 'cohere',
    name: 'Cohere', models: 'Command A+ · Command A',
    icon: '◈', siSlug: 'cohere', logoDomain: 'cohere.com',
    iconBg: 'rgba(39,110,241,0.12)', color: '#276ef1',
    statusPage: 'https://status.cohere.com',
    apiKeyUrl: 'https://dashboard.cohere.com/api-keys',
    ttftEstimate: '420',
    contextWindow: '256K',
    freeTier: true,
    tagline: 'Enterprise-grade RAG, retrieval, and agent AI. Command A+ offers reasoning with free-tier API access.',
    features: ['RAG', 'Agents', 'Tools', 'Reasoning', 'Free within limits'],
  },
];

/* ══════════════════════════════════════════════════════
   BACKEND CONFIG
══════════════════════════════════════════════════════ */
const API_BASE = 'https://lidabenzotracker.onrender.com/api/ai-status';
const API_LATEST = `${API_BASE}/latest`;
const API_HISTORY = `${API_BASE}/history`;

const DAY_MS = 86_400_000;
const DEFAULT_INTERVAL_MS = 300_000;
const HISTORY_DAYS = 90;
const POLL_AFTER_CHECK_MS = 16_000;
const CACHE_KEY = 'lida_ai_status_cache_v3';
const CACHE_TTL = 7 * DAY_MS;

const STATUS = {
  operational: { label: 'Operational', tone: 'operational' },
  degraded: { label: 'Degraded performance', tone: 'degraded' },
  partial_outage: { label: 'Partial outage', tone: 'outage' },
  major_outage: { label: 'Major outage', tone: 'outage' },
  outage: { label: 'Outage (legacy)', tone: 'outage' },
  maintenance: { label: 'Scheduled maintenance', tone: 'degraded' },
  unreachable: { label: 'Unreachable', tone: 'unknown' },
  unknown: { label: 'Unknown', tone: 'unknown' },
  unsupported: { label: 'Unsupported', tone: 'unknown' },
  stale: { label: 'Stale data', tone: 'unknown' },
  checking: { label: 'Checking…', tone: 'unknown' },
};

const state = {
  statuses: {},
  latest: {},
  history: {},
  rawLatest: null,
  rawHistory: null,
  latestSavedAt: 0,
  historySavedAt: 0,
  transport: 'checking',
  historyTransport: 'checking',
  schedule: null,
  clockOffset: 0,
  retryAt: 0,
  pollAt: 0,
  recoverySlot: null,
  refreshTimer: null,
  isRefreshing: false,
  currentFilter: 'all',
};

function statusKey(value) {
  return Object.hasOwn(STATUS, value) ? value : 'unknown';
}

function labelFor(key) {
  return STATUS[statusKey(key)].label;
}

function toneFor(key) {
  return STATUS[statusKey(key)].tone;
}

function isConfirmed(key) {
  return ['operational', 'degraded', 'partial_outage', 'major_outage', 'outage', 'maintenance'].includes(key);
}

function dateValue(value) {
  if (typeof value !== 'string') return null;
  const timestamp = Date.parse(value);
  return Number.isFinite(timestamp) ? timestamp : null;
}

function nonnegative(value) {
  return Number.isFinite(value) && value >= 0 ? value : null;
}

function escapeHtml(value) {
  return String(value ?? '').replace(/[&<>"']/g, char => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
  })[char]);
}

function retryAtFor(value, now) {
  if (!value?.trim()) return now + 60_000;
  const time = /^\d+$/.test(value.trim()) ? now + Number(value) * 1000 : Date.parse(value);
  return Number.isFinite(time) && time > now ? time : now + 60_000;
}

async function fetchBackend(url) {
  const now = Date.now();
  if (state.retryAt > now) return { error: 'rate_limited' };
  try {
    const response = await fetch(url, { cache: 'no-store', signal: AbortSignal.timeout(10_000) });
    if (response.status === 429) {
      state.retryAt = Math.max(state.retryAt, retryAtFor(response.headers.get('Retry-After'), Date.now()));
      return { error: 'rate_limited' };
    }
    if (!response.ok) return { error: 'unavailable' };
    try {
      return { data: await response.json() };
    } catch {
      return { error: 'invalid' };
    }
  } catch {
    return { error: 'unavailable' };
  }
}

function normalizeLatest(rows) {
  if (!Array.isArray(rows) || !rows.length) return null;
  const latest = {};
  let schedule = null;
  for (const row of rows) {
    if (!row || typeof row !== 'object' || typeof row.status !== 'string') return null;
    if (!PROVIDERS.some(p => p.backendId === row.provider)) continue;
    if (Object.hasOwn(latest, row.provider)) return null;
    const status = statusKey(row.status_detail ?? row.status);
    const checkedAt = dateValue(row.checked_at);
    const success = row.last_successful_check;
    const successStatus = statusKey(success?.status);
    const successAt = dateValue(success?.checked_at);
    const legacy = typeof row.status_detail !== 'string';

    latest[row.provider] = {
      state: legacy && isConfirmed(status) ? 'unknown' : status,
      checkedAt,
      responseTime: nonnegative(row.response_time_ms),
      lastSuccess: isConfirmed(successStatus) && successAt !== null
        ? { checkedAt: successAt, state: successStatus, legacy: success.legacy === true }
        : isConfirmed(status) && checkedAt !== null
          ? { checkedAt, state: status, legacy }
          : null,
      stale: row.stale === true,
      staleAfter: nonnegative(row.stale_after_ms) || 2 * DEFAULT_INTERVAL_MS,
      retryAfter: dateValue(row.retry_after_at),
      description: typeof row.description === 'string' ? row.description : '',
      source: typeof row.source === 'string' ? row.source : null,
    };
    const interval = row.monitoring_interval_ms;
    const next = dateValue(row.next_check_at);
    const serverTime = dateValue(row.server_time);
    if (Number.isInteger(interval) && interval >= DEFAULT_INTERVAL_MS && interval <= DAY_MS
        && next !== null && serverTime !== null && next > serverTime && next - serverTime <= interval) {
      schedule ??= { interval, next, serverTime, completed: dateValue(row.last_completed_slot_at) };
    }
  }
  return Object.keys(latest).length ? { latest, schedule } : null;
}

function normalizeHistory(body) {
  if (!body || typeof body !== 'object' || Array.isArray(body)) return null;
  const history = {};
  for (const provider of PROVIDERS) {
    if (!Object.hasOwn(body, provider.backendId)) continue;
    const rows = body[provider.backendId];
    if (!Array.isArray(rows)) return null;
    const seen = new Set();
    for (const day of rows) {
      if (!day || typeof day.date !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(day.date)
          || dateValue(day.date) === null || new Date(day.date).toISOString().slice(0, 10) !== day.date
          || typeof day.status !== 'string' || seen.has(day.date)) return null;
      seen.add(day.date);
    }
    history[provider.backendId] = rows.map(day => ({
      date: day.date,
      status: statusKey(day.status_detail ?? day.status),
      avg_response_time_ms: nonnegative(day.avg_response_time_ms ?? day.avg_latency),
      response_samples: nonnegative(day.response_samples),
      response_time_sum_ms: nonnegative(day.response_time_sum_ms),
      checks: nonnegative(day.checks),
      successful_checks: nonnegative(day.successful_checks),
      operational_checks: nonnegative(day.operational_checks),
    }));
  }
  return Object.keys(history).length || !Object.keys(body).length ? history : null;
}

function displayStatus(row, now) {
  if (!row) return { state: state.transport === 'checking' ? 'checking' : 'unknown' };
  const stale = row.stale || (row.lastSuccess && (
    row.lastSuccess.legacy || now - row.lastSuccess.checkedAt >= row.staleAfter
  ));
  const currentWithoutTimestamp = isConfirmed(row.state) && row.checkedAt === null;
  return {
    ...row,
    stale,
    state: currentWithoutTimestamp ? 'unknown'
      : stale && (isConfirmed(row.state) || row.lastSuccess?.legacy && row.state === 'unknown' && row.checkedAt === null)
        ? 'stale' : row.state,
  };
}

function recentDays(backendId) {
  const byDate = new Map((state.history[backendId] ?? []).map(day => [day.date, day]));
  const today = Math.floor((Date.now() + state.clockOffset) / DAY_MS) * DAY_MS;
  return Array.from({ length: HISTORY_DAYS }, (_, i) => {
    const date = new Date(today - (HISTORY_DAYS - 1 - i) * DAY_MS).toISOString().slice(0, 10);
    return byDate.get(date) ?? { date, status: 'unknown', checks: 0, avg_response_time_ms: null };
  });
}

function confirmedOperationalPercent(days) {
  const counts = days.reduce((total, day) => ({
    successful: total.successful + (day.successful_checks ?? 0),
    operational: total.operational + (day.operational_checks ?? 0),
  }), { successful: 0, operational: 0 });
  return counts.successful ? 100 * counts.operational / counts.successful : null;
}

function daysOperationalText(days) {
  const percent = confirmedOperationalPercent(days);
  return percent === null ? '–' : `${percent.toFixed(1)}%`;
}

function historyClass(status) {
  const tone = toneFor(status);
  return tone === 'operational' ? 'op' : tone === 'degraded' ? 'mi' : tone === 'outage' ? 'ot' : 'uk';
}

function historyTooltip(day) {
  if (!day.checks) return `${day.date} · No data`;
  const duration = day.avg_response_time_ms === null ? '' : ` · ${day.avg_response_time_ms} ms avg status endpoint response`;
  const coverage = day.successful_checks === null ? '' : ` · ${day.successful_checks}/${day.checks} confirmed checks`;
  return `${day.date} · ${labelFor(day.status)}${coverage}${duration}`;
}

function buildHistoryHtml(backendId) {
  return recentDays(backendId).map(day =>
    `<div class="hb ${historyClass(day.status)}" title="${escapeHtml(historyTooltip(day))}"></div>`
  ).join('');
}

function renderDashboard() {
  const now = Date.now() + state.clockOffset;
  state.statuses = Object.fromEntries(PROVIDERS.map(p => [p.id, displayStatus(state.latest[p.backendId], now)]));
  renderAllCards();
  updateGlobalBanner();
  updateStats();
  updateCommandStrip();
}

function syncSchedule(schedule, receivedAt) {
  state.schedule = schedule;
  state.clockOffset = schedule ? schedule.serverTime - receivedAt : 0;
}

function saveCache() {
  try {
    localStorage.setItem(CACHE_KEY, JSON.stringify({
      latest: state.rawLatest,
      latestSavedAt: state.latestSavedAt,
      history: state.rawHistory,
      historySavedAt: state.historySavedAt,
    }));
  } catch {
    // Private browsing and full storage can prevent local writes.
  }
}

function loadCache() {
  try {
    const cached = JSON.parse(localStorage.getItem(CACHE_KEY));
    if (!cached) return;
    const now = Date.now();
    if (cached.latestSavedAt <= now && now - cached.latestSavedAt <= CACHE_TTL) {
      const snapshot = normalizeLatest(cached.latest);
      if (snapshot) {
        state.latest = snapshot.latest;
        state.rawLatest = cached.latest;
        state.latestSavedAt = cached.latestSavedAt;
        syncSchedule(snapshot.schedule, cached.latestSavedAt);
        state.transport = 'cached';
      }
    }
    if (cached.historySavedAt <= now && now - cached.historySavedAt <= CACHE_TTL) {
      const history = normalizeHistory(cached.history);
      if (history) {
        state.history = history;
        state.rawHistory = cached.history;
        state.historySavedAt = cached.historySavedAt;
        state.historyTransport = 'cached';
      }
    }
  } catch {
    // An unreadable cache is ignored.
  }
}

function queueRefresh() {
  clearTimeout(state.refreshTimer);
  const now = Date.now();
  const scheduledPoll = state.schedule ? state.schedule.next - state.clockOffset + POLL_AFTER_CHECK_MS : 0;
  let delay = scheduledPoll > now ? scheduledPoll - now : state.schedule?.interval ?? DEFAULT_INTERVAL_MS;
  if (state.schedule && state.transport === 'online') {
    const slot = state.schedule.next - state.schedule.interval;
    if ((state.schedule.completed === null || state.schedule.completed < slot) && state.recoverySlot !== slot) {
      state.recoverySlot = slot;
      delay = Math.max(2_000, slot - state.clockOffset + POLL_AFTER_CHECK_MS - now);
    }
  }
  state.pollAt = Math.max(now + delay, state.retryAt);
  state.refreshTimer = setTimeout(() => refreshAll(), Math.min(2_147_000_000, state.pollAt - now));
}

async function refreshAll(isManual = false) {
  if (state.isRefreshing) return;
  state.isRefreshing = true;
  const btn = document.getElementById('refreshBtn');
  btn?.classList.add('spinning');

  try {
    const [latestResult, historyResult] = await Promise.all([
      fetchBackend(API_LATEST).then(result => ({ ...result, receivedAt: Date.now() })),
      fetchBackend(`${API_HISTORY}?days=${HISTORY_DAYS}`),
    ]);
    const latest = normalizeLatest(latestResult.data);
    const history = normalizeHistory(historyResult.data);
    if (latest) {
      state.latest = latest.latest;
      state.rawLatest = latestResult.data;
      state.latestSavedAt = latestResult.receivedAt;
      syncSchedule(latest.schedule, latestResult.receivedAt);
    }
    state.transport = latest ? 'online' : latestResult.error ?? 'invalid';

    if (history) {
      state.history = history;
      state.rawHistory = historyResult.data;
      state.historySavedAt = Date.now();
    }
    state.historyTransport = history ? 'online' : historyResult.error ?? 'invalid';

    if (latest || history) saveCache();
    if (isManual) {
      showToast(latest
        ? history ? 'Dashboard refreshed' : 'Status refreshed · history unavailable'
        : 'Latest status unavailable · showing last available data');
    }
    renderDashboard();
  } finally {
    btn?.classList.remove('spinning');
    state.isRefreshing = false;
    queueRefresh();
  }
}

function updateCountdown() {
  const seconds = state.schedule
    ? Math.ceil((state.schedule.next - Date.now() - state.clockOffset) / 1000) : null;
  const text = seconds === null ? '–' : seconds <= 0 ? 'Due'
    : seconds >= 3600 ? `${Math.floor(seconds / 3600)}h${Math.floor(seconds % 3600 / 60)}m`
      : `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;
  for (const id of ['csNext', 'countdown']) {
    const node = document.getElementById(id);
    if (node) node.textContent = text;
  }
  const arc = document.getElementById('countdownArc');
  if (arc) arc.style.strokeDashoffset = String(87.96 * (1 - Math.min(1,
    Math.max(0, (seconds ?? 0) * 1000 / (state.schedule?.interval ?? DEFAULT_INTERVAL_MS)))));
}

/* ══════════════════════════════════════════════════════
   RENDER
══════════════════════════════════════════════════════ */
function getSpeedTier(ttftStr) {
  const ms = parseInt(ttftStr);
  if (ms < 100) return { label: '⚡ Fastest', cls: 'speed-fastest', tip: `~${ms}ms avg` };
  if (ms < 400) return { label: '▲ Fast', cls: 'speed-fast', tip: `~${ms}ms avg` };
  if (ms < 700) return { label: '● Medium', cls: 'speed-medium', tip: `~${ms}ms avg` };
  return { label: '▼ Slow', cls: 'speed-slow', tip: `~${ms}ms avg` };
}

function renderCard(provider, status) {
  const p = provider;
  const s = status ?? { state: 'checking' };
  const tone = toneFor(s.state);
  const isUnsupported = s.state === 'unsupported';
  const endpointTime = isConfirmed(s.state) && s.responseTime != null ? `${s.responseTime} ms` : '–';
  const confirmedPercent = daysOperationalText(recentDays(p.backendId));
  const checkedStr = s.checkedAt ? `Checked ${timeAgo(s.checkedAt)}` : 'No completed check';
  const lastSuccess = s.lastSuccess && (!isConfirmed(s.state) || state.transport !== 'online')
    ? `Last successful${s.lastSuccess.legacy ? ' legacy' : ''} check: ${labelFor(s.lastSuccess.state)} · ${timeAgo(s.lastSuccess.checkedAt)}${s.stale ? ' · stale' : ''}`
    : '';
  const note = isUnsupported ? s.description || 'No supported public feed.'
    : s.state !== 'stale' && tone !== 'operational' ? s.description : '';
  const caveat = note || lastSuccess || s.retryAfter > Date.now() + state.clockOffset
    ? `<div class="status-caveat">
         ${note ? `<span>${escapeHtml(note)}</span>` : ''}
         ${lastSuccess ? `<span data-last-success="${s.lastSuccess.checkedAt}">${escapeHtml(lastSuccess)}</span>` : ''}
         ${s.retryAfter > Date.now() + state.clockOffset ? '<span>Status endpoint retry deferred</span>' : ''}
       </div>` : '';
  const filterState = tone === 'outage' ? 'outage' : tone === 'operational' ? 'operational'
    : ['checking', 'unsupported'].includes(s.state) ? '' : 'issues';
  const speed = getSpeedTier(p.ttftEstimate);
  const freePill = p.freeTier === true ? '<span class="feature-pill free">Free tier ✓</span>'
    : p.freeTier === 'limited' ? '<span class="feature-pill trial">Trial credits</span>'
      : '<span class="feature-pill paid">Paid only</span>';
  const featurePills = p.features.map(f => `<span class="feature-pill">${f}</span>`).join('');
  const histHtml = buildHistoryHtml(p.backendId);

  return `
    <div class="provider-card state-${tone}"
         style="--provider-color:${p.color}"
         data-filter-state="${filterState}"
         data-id="${p.id}"
         id="card-${p.id}">

      <!-- Header: icon + name + speed tier -->
      <div class="card-header">
        <div class="provider-icon" style="background:${p.iconBg}">
          ${p.siSlug ? `<img
            src="https://cdn.simpleicons.org/${p.siSlug}/${p.color.replace('#', '')}"
            class="provider-logo"
            alt="${p.name} logo"
            width="22" height="22"
            loading="lazy" decoding="async"
            data-domain="${p.logoDomain}"
            onerror="handleLogoError(this)"
          /><span class="provider-logo-fallback">${p.icon}</span>` : p.icon}
        </div>
        <div class="card-header-text">
          <div class="provider-name">${p.name}</div>
          <div class="provider-models">${p.models}</div>
        </div>
        <span class="speed-tag ${speed.cls}" title="Illustrative time to first token estimate: ${speed.tip}">${speed.label}</span>
      </div>

      <!-- Live status badge -->
      <div class="status-badge ${tone === 'unknown' ? (isUnsupported ? 'unavailable' : 'manual') : tone}">
        <span class="status-indicator"></span>
        ${labelFor(s.state)}
      </div>
      ${caveat}

      <!-- What this provider is best at -->
      <p class="provider-tagline">${p.tagline}</p>

      <!-- Feature pills + pricing tier -->
      <div class="feature-pills">
        ${featurePills}
        ${freePill}
      </div>

      <!-- Key metrics -->
      <div class="card-metrics">
        <div class="metric">
          <div class="metric-label" title="HTTP response time for the provider status feed">Status endpoint</div>
          <div class="metric-value ${endpointTime === '–' ? 'dim' : ''}">${endpointTime}</div>
        </div>
        <div class="metric">
          <div class="metric-label">TTFT est.</div>
          <div class="metric-value">${p.ttftEstimate}<span style="font-size:11px;color:var(--dim)">ms</span></div>
        </div>
        <div class="metric">
          <div class="metric-label">Context</div>
          <div class="metric-value">${p.contextWindow}</div>
        </div>
        <div class="metric">
          <div class="metric-label" title="Operational share of confirmed checks over 90 days">Operational (90d)</div>
          <div class="metric-value">${confirmedPercent}</div>
        </div>
      </div>

      <!-- 90-day sparkline (real backend data) -->
      <div class="card-history" onclick="openHistoryModal('${p.id}')">
        <div class="history-label">
          <span>90-day history</span>
          <span style="display:flex;align-items:center;gap:8px">
            <span class="history-expand-hint">↗ expand</span>
          </span>
        </div>
        <div class="history-blocks">${histHtml}</div>
      </div>

      <!-- Data source label -->
      <div class="card-source">
        <svg viewBox="0 0 12 12" fill="none" stroke="currentColor" stroke-width="1.4"><circle cx="6" cy="6" r="5"/><path d="M6 5v3M6 4h.01"/></svg>
        <span class="card-source-text${isUnsupported ? ' unavail' : ''}">${escapeHtml(s.source ?? 'Status source pending')}</span>
      </div>

      <!-- Footer: timestamp + quick links -->
      <div class="card-footer">
        <span class="last-checked" data-checked-at="${s.checkedAt ?? ''}">${checkedStr}</span>
        <div style="display:flex;gap:14px;align-items:center">
          <a class="api-key-link" href="${p.apiKeyUrl}" target="_blank" rel="noopener" title="Get API key">
            API key
            <svg viewBox="0 0 12 12" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M2 10L10 2M5 2h5v5"/></svg>
          </a>
          <a class="status-link" href="${p.statusPage}" target="_blank" rel="noopener">
            Status
            <svg viewBox="0 0 12 12" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M2 10L10 2M5 2h5v5"/></svg>
          </a>
        </div>
      </div>
    </div>`;
}

function renderAllCards() {
  const grid = document.getElementById('providerGrid');
  grid.innerHTML = PROVIDERS.map(p => renderCard(p, state.statuses[p.id])).join('');
  applyFilter(state.currentFilter);
  requestAnimationFrame(() => {
    staggerCards(true);
    setTimeout(staggerHistoryBlocks, 180);
  });
  // Refresh new sections
  if (typeof renderBestFor === 'function') renderBestFor();
  if (typeof renderSpeedBars === 'function') renderSpeedBars();
  if (typeof renderCompareTable === 'function') renderCompareTable();
  if (typeof renderIncidentLog === 'function') renderIncidentLog();
}

function updateGlobalBanner() {
  const banner = document.getElementById('globalBanner');
  const text = document.getElementById('globalText');
  const vals = Object.values(state.statuses);
  const monitored = vals.filter(s => s.state !== 'unsupported');
  const ops = monitored.filter(s => s.state === 'operational').length;
  const outage = monitored.some(s => toneFor(s.state) === 'outage');
  const issue = monitored.some(s => toneFor(s.state) === 'degraded');
  const incomplete = monitored.some(s => toneFor(s.state) === 'unknown');
  const available = state.transport === 'online';

  banner.className = !available ? 'loading' : outage ? 'outage'
    : issue || incomplete ? 'degraded' : ops ? 'operational' : 'loading';
  if (!available) {
    text.textContent = state.transport === 'checking' ? 'Loading provider status…'
      : state.transport === 'rate_limited' ? 'Status API rate limited · showing available data'
        : 'Latest status unavailable · showing last available data';
  } else if (outage) {
    text.textContent = 'Provider outage reported · see affected cards';
  } else if (issue) {
    text.textContent = 'Provider issues or maintenance reported';
  } else if (incomplete) {
    text.textContent = 'Some provider statuses could not be confirmed';
  } else {
    text.textContent = ops ? `All ${ops} monitored providers operational` : 'No monitored providers';
  }

  document.getElementById('operationalCount').textContent =
    monitored.filter(s => isConfirmed(s.state)).length;
  const indicator = document.getElementById('backendConnection');
  indicator.dataset.connection = available ? 'online' : 'offline';
  indicator.querySelector('.backend-label').textContent = available ? 'Backend online'
    : state.transport === 'checking' ? 'Connecting' : 'Latest unavailable';
}

function updateStats() {
  const success = Math.max(0, ...Object.values(state.latest).map(s => s.lastSuccess?.checkedAt ?? 0));
  document.getElementById('updatedLabel').textContent = success
    ? `Last confirmed ${timeAgo(success)}` : 'No confirmed checks yet';
  document.querySelectorAll('[data-checked-at]').forEach(node => {
    if (node.dataset.checkedAt) node.textContent = `Checked ${timeAgo(Number(node.dataset.checkedAt))}`;
  });
  document.querySelectorAll('[data-last-success]').forEach(node => {
    const row = state.statuses[node.closest('.provider-card').dataset.id];
    const last = row.lastSuccess;
    node.textContent = `Last successful${last.legacy ? ' legacy' : ''} check: ${labelFor(last.state)} · ${timeAgo(last.checkedAt)}${row.stale ? ' · stale' : ''}`;
  });
}

/* ══════════════════════════════════════════════════════
   FILTER
══════════════════════════════════════════════════════ */
function setFilter(filter, btn) {
  state.currentFilter = filter;
  document.querySelectorAll('.filter-btn').forEach(b => b.classList.remove('active'));
  btn.classList.add('active');
  applyFilter(filter);
}

function applyFilter(filter) {
  document.querySelectorAll('.provider-card').forEach(card => {
    if (filter === 'all') { card.style.display = ''; return; }
    const group = card.dataset.filterState;
    card.style.display = group === filter || filter === 'issues' && group === 'outage' ? '' : 'none';
  });
}

/* ══════════════════════════════════════════════════════
   UTILITIES
══════════════════════════════════════════════════════ */
function timeAgo(ts) {
  const sec = Math.max(0, Math.round((Date.now() + state.clockOffset - ts) / 1000));
  if (sec < 5) return 'just now';
  if (sec < 60) return `${sec}s ago`;
  if (sec < 3600) return `${Math.floor(sec / 60)}m ago`;
  const h = Math.floor(sec / 3600);
  const m = Math.floor((sec % 3600) / 60);
  return m > 0 ? `${h}h ${m}m ago` : `${h}h ago`;
}

function showToast(msg) {
  const t = document.getElementById('toast');
  t.textContent = msg;
  t.classList.add('show');
  setTimeout(() => t.classList.remove('show'), 3000);
}

let _networkModalShown = false;
/* ══════════════════════════════════════════════════════
   INIT
══════════════════════════════════════════════════════ */
function init() {
  startSysClock();
  renderShareButtons();
  loadCache();
  renderDashboard();
  refreshAll();
  setInterval(() => {
    updateCountdown();
    const now = Date.now() + state.clockOffset;
    const changed = PROVIDERS.some(p =>
      state.statuses[p.id]?.stale !== displayStatus(state.latest[p.backendId], now).stale);
    if (changed) renderDashboard();
    else updateStats();
  }, 1000);
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden && state.pollAt && Date.now() >= state.pollAt) refreshAll();
  });
}

/* ══════════════════════════════════════════════════════
   MISSION CONTROL ,  COMMAND STRIP (Stock-terminal style)
══════════════════════════════════════════════════════ */

function startSysClock() { initCommandStrip(); } // backward-compat alias

function initCommandStrip() {
  // ── Clock ──
  const clockEl = document.getElementById('sysTime');
  if (clockEl) {
    const tick = () => { clockEl.textContent = new Date().toTimeString().slice(0, 8); };
    tick(); setInterval(tick, 1000);
  }

  // ── Initial ticker text (before data loads) ──
  _buildTicker();

}

function updateCommandStrip() {
  _buildChips();
  _buildTicker();
  updateRightStats();
  updateCountdown();
}

/* Build provider status chips */
function _buildChips() {
  const wrap = document.getElementById('csChips');
  if (!wrap) return;

  const shortNames = {
    openai: 'GPT', anthropic: 'CLDE', google: 'GEMN',
    mistral: 'MSTR', groq: 'GROQ', deepseek: 'DSKP',
    perplexity: 'PPLX', xai: 'XAI', cohere: 'COHR',
  };

  wrap.innerHTML = PROVIDERS.map(p => {
    const s = state.statuses[p.id];
    const tone = toneFor(s?.state);
    const cls = tone === 'operational' ? 'op' : tone === 'degraded' ? 'deg' : tone === 'outage' ? 'out' : 'unk';
    const latTxt = isConfirmed(s?.state) && s.responseTime != null ? `${s.responseTime}ms` : '–';
    const abbr = shortNames[p.id] || p.id.slice(0, 4).toUpperCase();
    return `<div class="cs-chip ${cls}" title="${labelFor(s?.state)} · status endpoint response time">
      <span class="cs-chip-dot"></span>${abbr}<span class="cs-chip-lat">${latTxt}</span>
    </div>`;
  }).join('');
}

/* Build scrolling ticker text from live data */
function _buildTicker() {
  const el = document.getElementById('csTicker');
  if (!el) return;

  const providerItems = PROVIDERS.map(p =>
    `${p.name.toUpperCase()}  ${labelFor(state.statuses[p.id]?.state).toUpperCase()}`
  ).join('    ·    ');
  const sysLine = state.schedule
    ? `MONITOR INTERVAL ${state.schedule.interval / 60_000} MIN · LIDA OPS DASHBOARD`
    : 'LIDA OPS DASHBOARD';

  const full = `${providerItems}    ◆    ${sysLine}`;
  // Double the text so the translateX(-50%) loop is seamless
  el.textContent = full + '          ' + full;
  // Reset animation so the new text starts from the left
  el.style.animation = 'none';
  requestAnimationFrame(() => { el.style.animation = 'ticker-scroll 70s linear infinite'; });
}

function updateRightStats() {
  const el = document.getElementById('csUptime');
  const vals = Object.values(state.statuses).filter(s => isConfirmed(s.state));
  const operational = vals.filter(s => s.state === 'operational').length;
  el.textContent = vals.length ? `${operational}/${vals.length}` : '–';
  el.className = `cs-stat-val ${!vals.length ? '' : operational === vals.length ? 'green' : 'amber'}`;
}

// Stagger cards in with spring entrance
function staggerCards(isInitial = false) {
  document.querySelectorAll('.provider-card').forEach((card, i) => {
    const delay = isInitial ? i * 65 : 25;
    setTimeout(() => card.classList.add('card-visible'), delay);
  });
}

// Stagger history blocks per-row like telemetry data streaming in
function staggerHistoryBlocks() {
  document.querySelectorAll('.history-blocks').forEach(row => {
    const blocks = row.querySelectorAll('.hb');
    blocks.forEach((block, i) => {
      block.classList.remove('hb-ready');
      setTimeout(() => block.classList.add('hb-ready'), i * 4);
    });
    // Blinking live-dot on the most recent (rightmost) block
    const last = blocks[blocks.length - 1];
    if (last && !last.querySelector('.hb-live-marker')) {
      last.style.position = 'relative';
      const dot = document.createElement('div');
      dot.className = 'hb-live-marker';
      last.appendChild(dot);
    }
  });
}

/* ══════════════════════════════════════════════════════
   SOCIAL SHARE
══════════════════════════════════════════════════════ */

function renderShareButtons() {
  const container = document.getElementById('shareButtons');
  if (!container) return;

  const shareUrl = 'https://www.lidasoftware.online/tools/ai-status/';
  const shareText = 'Check provider-reported status for OpenAI, Anthropic, Gemini, Groq, DeepSeek and more with LiDa Software.';
  const shareTitle = 'AI API Status ,  Is it Down? | LiDa Software';

  container.innerHTML = `
    <a href="https://twitter.com/intent/tweet?url=${encodeURIComponent(shareUrl)}&text=${encodeURIComponent(shareText)}"
       target="_blank" rel="noopener" class="social-share-btn share-x">
      <svg fill="currentColor" viewBox="0 0 24 24"><path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z"/></svg>
      X / Twitter
    </a>
    <a href="https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(shareUrl)}"
       target="_blank" rel="noopener" class="social-share-btn share-li">
      <svg fill="currentColor" viewBox="0 0 24 24"><path d="M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433c-1.144 0-2.063-.926-2.063-2.065 0-1.138.92-2.063 2.063-2.063 1.14 0 2.064.925 2.064 2.063 0 1.139-.925 2.065-2.064 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z"/></svg>
      LinkedIn
    </a>
    <a href="https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(shareUrl)}"
       target="_blank" rel="noopener" class="social-share-btn share-fb">
      <svg fill="currentColor" viewBox="0 0 24 24"><path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z"/></svg>
      Facebook
    </a>
    <button class="social-share-btn share-copy" id="shareCopyBtn">
      <svg fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z"/></svg>
      Copy Link
    </button>
  `;

  document.getElementById('shareCopyBtn').onclick = () => {
    navigator.clipboard.writeText(shareUrl).then(() => showToast('Link copied to clipboard ✔'));
  };

  // Native share on mobile
  if (navigator.share && /Android|iPhone|iPad|iPod/i.test(navigator.userAgent)) {
    const btn = document.createElement('button');
    btn.className = 'social-share-btn';
    btn.innerHTML = '↗2️ Share';
    btn.onclick = async () => {
      try { await navigator.share({ title: shareTitle, text: shareText, url: shareUrl }); }
      catch (e) { if (e.name !== 'AbortError') console.error(e); }
    };
    container.prepend(btn);
  }
}

/* ══════════════════════════════════════════════════════
   HISTORY MODAL + CANVAS CHART
══════════════════════════════════════════════════════ */

// ── DOM scaffold (injected once) ─────────────────────────────
(function createModal() {
  const el = document.createElement('div');
  el.id = 'historyModal';
  el.innerHTML = `
    <div class="hm-backdrop" id="hmBackdrop"></div>
    <div class="hm-panel" role="dialog" aria-modal="true" aria-labelledby="hmTitle">
      <div class="hm-header">
        <div class="hm-icon" id="hmIcon"></div>
        <div class="hm-title">
          <h2 id="hmTitle"></h2>
          <p id="hmSubtitle"></p>
        </div>
        <button class="hm-close" id="hmClose" aria-label="Close">×</button>
      </div>
      <div class="hm-stats" id="hmStats"></div>
      <div class="hm-chart-wrap">
        <div class="hm-chart-title">Status endpoint response time (ms) · 90-day window</div>
        <canvas id="historyCanvas" height="220"></canvas>
      </div>
      <div class="hm-timeline-wrap">
        <div class="hm-timeline-title">Status timeline</div>
        <div class="hm-timeline" id="hmTimeline"></div>
        <div class="hm-date-labels" id="hmDateLabels"></div>
      </div>
      <div class="hm-legend">
        <div class="hm-legend-item"><span class="hm-legend-dot" style="background:rgba(34,197,94,.75)"></span>Operational</div>
        <div class="hm-legend-item"><span class="hm-legend-dot" style="background:rgba(245,158,11,.75)"></span>Degraded / maintenance</div>
        <div class="hm-legend-item"><span class="hm-legend-dot" style="background:rgba(239,68,68,.85)"></span>Outage</div>
        <div class="hm-legend-item"><span class="hm-legend-dot" style="background:rgba(71,85,105,.4)"></span>Unconfirmed / no data</div>
      </div>
    </div>
    <div class="hm-tooltip" id="hmTooltip"></div>`;
  document.body.appendChild(el);

  document.getElementById('hmClose').addEventListener('click', closeHistoryModal);
  document.getElementById('hmBackdrop').addEventListener('click', closeHistoryModal);
  document.addEventListener('keydown', e => { if (e.key === 'Escape') closeHistoryModal(); });
})();

// ── Open / Close ────────────────────────────────────────────
function openHistoryModal(providerId) {
  const p = PROVIDERS.find(x => x.id === providerId);
  if (!p) return;

  const allDays = recentDays(p.backendId);
  const days = allDays.filter(day => day.checks);

  // ── Header
  document.getElementById('hmIcon').textContent = p.icon;
  document.getElementById('hmIcon').style.background = p.iconBg;
  document.getElementById('hmTitle').textContent = p.name;
  document.getElementById('hmSubtitle').textContent =
    `${p.models} · Last 90 UTC days${state.historyTransport === 'online' ? '' : ' · history may be incomplete'}`;

  // ── Stats row
  const latDays = days.filter(d => d.avg_response_time_ms != null);
  const samples = latDays.reduce((sum, day) => sum + (day.response_samples ?? 0), 0);
  const total = latDays.reduce((sum, day) => sum + (day.response_time_sum_ms ?? 0), 0);
  const avgLat = samples ? Math.round(total / samples) : null;
  const minLat = latDays.length ? Math.min(...latDays.map(d => d.avg_response_time_ms)) : null;
  const maxLat = latDays.length ? Math.max(...latDays.map(d => d.avg_response_time_ms)) : null;
  const upPct = daysOperationalText(days);

  document.getElementById('hmStats').innerHTML = `
    <div class="hm-stat">
      <div class="hm-stat-label">Avg response</div>
      <div class="hm-stat-value">${avgLat != null ? avgLat + '<small style="font-size:12px;font-weight:400;color:var(--dim)">ms</small>' : ','}</div>
    </div>
    <div class="hm-stat">
      <div class="hm-stat-label">Best day</div>
      <div class="hm-stat-value good">${minLat != null ? minLat + '<small style="font-size:12px;font-weight:400;color:var(--dim)">ms</small>' : ','}</div>
    </div>
    <div class="hm-stat">
      <div class="hm-stat-label">Worst day</div>
      <div class="hm-stat-value warn">${maxLat != null ? maxLat + '<small style="font-size:12px;font-weight:400;color:var(--dim)">ms</small>' : ','}</div>
    </div>
    <div class="hm-stat">
      <div class="hm-stat-label" title="Share of confirmed checks">Operational</div>
      <div class="hm-stat-value">${upPct}</div>
    </div>`;

  // ── Status endpoint response chart
  drawResponseTimeChart(allDays, p.color);

  // ── Status timeline bars
  const tl = document.getElementById('hmTimeline');
  const tooltip = document.getElementById('hmTooltip');

  tl.innerHTML = allDays.map((d, i) => {
    const cls = historyClass(d.status);
    return `<div class="hm-bar ${cls}" data-i="${i}"></div>`;
  }).join('');

  // Tooltip on bar hover
  tl.querySelectorAll('.hm-bar').forEach((bar, i) => {
    const d = allDays[i];
    bar.addEventListener('mouseenter', e => {
      if (!d.date) return;
      tooltip.textContent = historyTooltip(d);
      tooltip.classList.add('show');
      positionTooltip(e);
    });
    bar.addEventListener('mousemove', positionTooltip);
    bar.addEventListener('mouseleave', () => tooltip.classList.remove('show'));
  });

  // Date labels: oldest, midpoint, newest
  const dl = document.getElementById('hmDateLabels');
  const labels = allDays.filter(d => d.date);
  const oldest = labels[0]?.date ?? '';
  const mid = labels[Math.floor(labels.length / 2)]?.date ?? '';
  const newest = labels[labels.length - 1]?.date ?? '';
  dl.innerHTML = `<span>${oldest}</span><span>${mid}</span><span>${newest}</span>`;

  // ── Open
  document.getElementById('historyModal').classList.add('open');
  document.body.style.overflow = 'hidden';
}

function closeHistoryModal() {
  document.getElementById('historyModal').classList.remove('open');
  document.body.style.overflow = '';
}

function positionTooltip(e) {
  const t = document.getElementById('hmTooltip');
  if (t) {
    t.style.left = (e.clientX + 14) + 'px';
    t.style.top = (e.clientY - 36) + 'px';
  }
}


// ── Status endpoint response area chart ─────────────────────────────
function drawResponseTimeChart(days, providerColor) {
  const canvas = document.getElementById('historyCanvas');
  const dpr = window.devicePixelRatio || 1;
  const W = canvas.offsetWidth || canvas.parentElement.clientWidth || 800;
  const H = 220;
  canvas.width = W * dpr;
  canvas.height = H * dpr;
  canvas.style.height = H + 'px';
  const ctx = canvas.getContext('2d');
  ctx.scale(dpr, dpr);

  const PAD = { top: 16, right: 24, bottom: 40, left: 58 };
  const cW = W - PAD.left - PAD.right;
  const cH = H - PAD.top - PAD.bottom;

  // ── Background
  ctx.fillStyle = 'rgba(255,255,255,0.018)';
  roundRect(ctx, 0, 0, W, H, 10);
  ctx.fill();

  // Only successful status-feed responses contribute measurement points.
  const latData = days
    .map((d, i) => ({ i, val: d.avg_response_time_ms, date: d.date, status: d.status }))
    .filter(d => d.val != null);

  if (!latData.length) {
    canvas.onmousemove = canvas.onmouseleave = null;
    // Not enough data ,  draw friendly message
    ctx.fillStyle = 'rgba(148,163,184,0.4)';
    ctx.font = '14px Inter, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('No response-time measurements', W / 2, H / 2);
    return;
  }

  const totalSlots = Math.max(90, days.length);
  const xOf = i => PAD.left + (i / (totalSlots - 1)) * cW;

  const vals = latData.map(d => d.val);
  const maxV = Math.max(...vals) * 1.15 || 1;
  const yOf = v => PAD.top + cH - (v / maxV) * cH;

  // ── Y-axis grid lines + labels
  const steps = 5;
  for (let s = 0; s <= steps; s++) {
    const v = (maxV / steps) * s;
    const y = yOf(v);
    ctx.beginPath();
    ctx.strokeStyle = s === 0 ? 'rgba(255,255,255,0.08)' : 'rgba(255,255,255,0.04)';
    ctx.lineWidth = 1;
    ctx.moveTo(PAD.left, y);
    ctx.lineTo(PAD.left + cW, y);
    ctx.stroke();

    ctx.fillStyle = 'rgba(148,163,184,0.5)';
    ctx.font = `10px 'JetBrains Mono', monospace`;
    ctx.textAlign = 'right';
    ctx.fillText(Math.round(v) + 'ms', PAD.left - 8, y + 3.5);
  }

  // ── Status band background (coloured regions per day)
  days.forEach((d, i) => {
    if (!isConfirmed(d.status)) return;
    const x0 = xOf(Math.max(0, i - 0.5));
    const x1 = xOf(Math.min(days.length - 1, i + 0.5));
    const tone = toneFor(d.status);
    const col = tone === 'operational' ? 'rgba(34,197,94,0.04)'
      : tone === 'degraded' ? 'rgba(245,158,11,0.08)'
        : 'rgba(239,68,68,0.10)';
    ctx.fillStyle = col;
    ctx.fillRect(x0, PAD.top, x1 - x0, cH);
  });

  // ── Gradient area fill
  const grad = ctx.createLinearGradient(0, PAD.top, 0, PAD.top + cH);
  grad.addColorStop(0, hexAlpha(providerColor, 0.35));
  grad.addColorStop(1, hexAlpha(providerColor, 0.0));

  const segments = [];
  for (const point of latData) {
    const group = segments.at(-1);
    if (group && point.i === group.at(-1).i + 1) group.push(point);
    else segments.push([point]);
  }

  for (const group of segments) {
    const first = group[0];
    const last = group.at(-1);
    ctx.beginPath();
    ctx.moveTo(xOf(first.i), PAD.top + cH);
    group.forEach(d => ctx.lineTo(xOf(d.i), yOf(d.val)));
    ctx.lineTo(xOf(last.i), PAD.top + cH);
    ctx.closePath();
    ctx.fillStyle = grad;
    ctx.fill();

    ctx.beginPath();
    ctx.moveTo(xOf(first.i), yOf(first.val));
    group.slice(1).forEach(d => ctx.lineTo(xOf(d.i), yOf(d.val)));
    ctx.strokeStyle = providerColor;
    ctx.lineWidth = 2.5;
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    ctx.stroke();
  }

  // ── Dots at each data point
  latData.forEach(d => {
    ctx.beginPath();
    ctx.arc(xOf(d.i), yOf(d.val), 3.5, 0, Math.PI * 2);
    ctx.fillStyle = providerColor;
    ctx.fill();
    ctx.strokeStyle = '#0d0d1c';
    ctx.lineWidth = 2;
    ctx.stroke();
  });

  // ── Interactive hover tooltip via mouse move on canvas
  canvas._latData = latData;
  canvas._totalSlots = totalSlots;
  canvas._PAD = PAD;
  canvas._cW = cW;
  canvas._cH = cH;
  canvas._maxV = maxV;
  canvas._providerColor = providerColor;
  canvas._days = days;
  canvas.onmousemove = canvasHover;
  canvas.onmouseleave = () => {
    const tip = document.getElementById('hmTooltip');
    tip.classList.remove('show');
    // Redraw to clear crosshair
    drawResponseTimeChart(canvas._days, canvas._providerColor);
  };
}

function canvasHover(e) {
  const canvas = e.target;
  const { _latData: latData, _totalSlots: totalSlots,
    _PAD: PAD, _cW: cW, _cH: cH, _maxV: maxV,
    _providerColor: color, _days: days } = canvas;

  const rect = canvas.getBoundingClientRect();
  const mx = e.clientX - rect.left;

  // Find nearest data point
  const xOf = i => PAD.left + (i / (totalSlots - 1)) * cW;
  let nearest = null, nearestDist = Infinity;
  latData.forEach(d => {
    const dist = Math.abs(xOf(d.i) - mx);
    if (dist < nearestDist) { nearestDist = dist; nearest = d; }
  });
  if (!nearest || nearestDist > cW / totalSlots * 2) return;

  // Redraw to paint crosshair cleanly
  drawResponseTimeChart(days, color);

  const ctx = canvas.getContext('2d');
  const yOf = v => PAD.top + cH - (v / maxV) * cH;
  const x = xOf(nearest.i);
  const y = yOf(nearest.val);

  // Vertical crosshair
  ctx.beginPath();
  ctx.strokeStyle = 'rgba(255,255,255,0.15)';
  ctx.lineWidth = 1;
  ctx.setLineDash([4, 4]);
  ctx.moveTo(x, PAD.top);
  ctx.lineTo(x, PAD.top + cH);
  ctx.stroke();
  ctx.setLineDash([]);

  // Highlight dot
  ctx.beginPath();
  ctx.arc(x, y, 6, 0, Math.PI * 2);
  ctx.fillStyle = color;
  ctx.fill();
  ctx.strokeStyle = '#fff';
  ctx.lineWidth = 2;
  ctx.stroke();

  // Tooltip
  const tip = document.getElementById('hmTooltip');
  tip.textContent = historyTooltip(days[nearest.i]);
  tip.classList.add('show');
  positionTooltip(e);
}

// ── Helpers ───────────────────────────────────────────────────
function hexAlpha(hex, alpha) {
  // Converts a CSS hex colour to rgba(r,g,b,alpha)
  let c = hex.replace('#', '');
  if (c.length === 3) c = c.split('').map(x => x + x).join('');
  const r = parseInt(c.slice(0, 2), 16);
  const g = parseInt(c.slice(2, 4), 16);
  const b = parseInt(c.slice(4, 6), 16);
  return `rgba(${r},${g},${b},${alpha})`;
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.arcTo(x + w, y, x + w, y + r, r);
  ctx.lineTo(x + w, y + h - r);
  ctx.arcTo(x + w, y + h, x + w - r, y + h, r);
  ctx.lineTo(x + r, y + h);
  ctx.arcTo(x, y + h, x, y + h - r, r);
  ctx.lineTo(x, y + r);
  ctx.arcTo(x, y, x + r, y, r);
  ctx.closePath();
}


/* ══════════════════════════════════════════════════════
   BEST-FOR PICKER
══════════════════════════════════════════════════════ */
const BEST_FOR_CARDS = [
  {
    icon: '🏆',
    label: 'Best Overall',
    desc: 'Frontier reasoning & coding',
    providerId: 'openai',
    color: '#10a37f',
  },
  {
    icon: '⚡',
    label: 'Fastest API',
    desc: 'Lowest latency inference',
    providerId: 'groq',
    color: '#7c3aed',
  },
  {
    icon: '📚',
    label: 'Longest Context',
    desc: 'Up to 1M tokens',
    providerId: 'google',
    color: '#4285f4',
  },
  {
    icon: '💰',
    label: 'Best Value',
    desc: 'Cheapest cost-per-token',
    providerId: 'deepseek',
    color: '#2563eb',
  },
  {
    icon: '🔒',
    label: 'Privacy First',
    desc: 'European, open-source',
    providerId: 'mistral',
    color: '#f97316',
  },
  {
    icon: '🌐',
    label: 'Real-Time Search',
    desc: 'Web-grounded answers',
    providerId: 'perplexity',
    color: '#20b2aa',
  },
  {
    icon: '🧠',
    label: 'Best Reasoning',
    desc: 'Extended thinking model',
    providerId: 'anthropic',
    color: '#d97706',
  },
  {
    icon: '📡',
    label: 'Live Data Access',
    desc: 'X/Twitter realtime feed',
    providerId: 'xai',
    color: '#e2e8f0',
  },
];

function renderBestFor() {
  const grid = document.getElementById('bestForGrid');
  if (!grid) return;
  grid.innerHTML = BEST_FOR_CARDS.map(c => {
    const p = PROVIDERS.find(x => x.id === c.providerId);
    const s = state.statuses[c.providerId];
    const stateClass = toneFor(s?.state);
    return `
      <div class="bf-card" onclick="highlightProvider('${c.providerId}')" style="--bf-color:${c.color}">
        <div class="bf-icon">${c.icon}</div>
        <div class="bf-label">${c.label}</div>
        <div class="bf-desc">${c.desc}</div>
        <div class="bf-provider-row">
          <span class="bf-name">${p ? p.name : c.providerId}</span>
          <span class="bf-status-dot ${stateClass}"></span>
        </div>
      </div>`;
  }).join('');
}

let _highlightTimer = null;
function highlightProvider(id) {
  // Scroll to cards grid
  document.getElementById('providerGrid')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  clearTimeout(_highlightTimer);
  document.querySelectorAll('.provider-card').forEach(c => c.classList.remove('bf-highlight'));
  const card = document.getElementById(`card-${id}`);
  if (card) {
    card.classList.add('bf-highlight');
    _highlightTimer = setTimeout(() => card.classList.remove('bf-highlight'), 3000);
  }
}

/* ══════════════════════════════════════════════════════
   SPEED COMPARISON BAR CHART
══════════════════════════════════════════════════════ */
function renderSpeedBars() {
  const container = document.getElementById('speedBars');
  if (!container) return;

  // Sort by TTFT ascending (fastest first)
  const sorted = [...PROVIDERS].sort((a, b) => parseInt(a.ttftEstimate) - parseInt(b.ttftEstimate));
  const maxMs = Math.max(...sorted.map(p => parseInt(p.ttftEstimate)));

  container.innerHTML = sorted.map(p => {
    const ms = parseInt(p.ttftEstimate);
    const pct = (ms / maxMs) * 100;
    const s = state.statuses[p.id];
    const stateClass = toneFor(s?.state);

    const barColor = ms < 100 ? '#a78bfa'
      : ms < 400 ? '#22c55e'
        : ms < 700 ? '#f59e0b'
          : '#ef4444';

    return `
      <div class="sb-row">
        <div class="sb-label">
          <span class="sb-status-dot ${stateClass}"></span>
          <span class="sb-name">${p.name}</span>
        </div>
        <div class="sb-bar-track">
          <div class="sb-bar-fill" style="width:${pct}%;background:${barColor}" data-ms="${ms}"></div>
        </div>
        <div class="sb-ms">${ms}<small>ms</small></div>
      </div>`;
  }).join('');

  // Animate bars in
  requestAnimationFrame(() => {
    container.querySelectorAll('.sb-bar-fill').forEach((bar, i) => {
      bar.style.width = '0';
      setTimeout(() => { bar.style.width = bar.dataset.ms / maxMs * 100 + '%'; }, i * 80 + 100);
    });
  });
}

/* ══════════════════════════════════════════════════════
   SORTABLE COMPARISON TABLE
══════════════════════════════════════════════════════ */
const _tableSort = { col: null, dir: 1 };

function contextToK(str) {
  if (!str) return 0;
  const match = str.match(/(\d+(\.\d+)?)(K|M)?/i);
  if (!match) return 0;
  const n = parseFloat(match[1]);
  const unit = (match[3] || '').toUpperCase();
  return unit === 'M' ? n * 1000 : n;
}

function statusOrder(id) {
  const s = state.statuses[id]?.state;
  return ['operational', 'degraded', 'outage', 'unknown'].indexOf(toneFor(s));
}

function sortTable(col, th) {
  if (_tableSort.col === col) _tableSort.dir *= -1;
  else { _tableSort.col = col; _tableSort.dir = 1; }

  document.querySelectorAll('.th-sort').forEach(t => t.classList.remove('sort-asc', 'sort-desc'));
  th.classList.add(_tableSort.dir === 1 ? 'sort-asc' : 'sort-desc');

  renderCompareTable();
}

function renderCompareTable() {
  const tbody = document.getElementById('compareBody');
  if (!tbody) return;

  let rows = [...PROVIDERS];
  const col = _tableSort.col;
  const dir = _tableSort.dir;

  if (col) {
    rows.sort((a, b) => {
      let va, vb;
      if (col === 'ttft') { va = parseInt(a.ttftEstimate); vb = parseInt(b.ttftEstimate); }
      else if (col === 'uptime') {
        va = confirmedOperationalPercent(recentDays(a.backendId)) ?? -1;
        vb = confirmedOperationalPercent(recentDays(b.backendId)) ?? -1;
      }
      else if (col === 'context') { va = contextToK(a.contextWindow); vb = contextToK(b.contextWindow); }
      else if (col === 'status') { va = statusOrder(a.id); vb = statusOrder(b.id); }
      else { va = 0; vb = 0; }
      return (va - vb) * dir;
    });
  }

  tbody.innerHTML = rows.map(p => {
    const s = state.statuses[p.id];
    const stateLabel = labelFor(s?.state);
    const stateClass = toneFor(s?.state);

    const ms = parseInt(p.ttftEstimate);
    const ttftClass = ms < 100 ? 'speed-fastest-text' : ms < 400 ? 'good' : ms < 700 ? 'warn' : 'bad';

    const freePill = p.freeTier === true ? '<span class="ct-pill free">✓ Free</span>'
      : p.freeTier === 'limited' ? '<span class="ct-pill trial">Trial</span>'
        : '<span class="ct-pill paid">Paid</span>';

    const topFeatures = p.features.slice(0, 2).map(f => `<span class="ct-pill">${f}</span>`).join('');

    return `
      <tr class="ct-row" onclick="highlightProvider('${p.id}')" title="Click to highlight card">
        <td class="ct-provider">
          <span class="ct-status-dot ${stateClass}"></span>
          <strong>${p.name}</strong>
          <small>${p.models.split('·')[0].trim()}</small>
        </td>
        <td><span class="ct-badge ${stateClass}">${stateLabel}</span></td>
        <td class="mono ${ttftClass}">${p.ttftEstimate}ms</td>
        <td class="mono">${daysOperationalText(recentDays(p.backendId))}</td>
        <td class="mono">${p.contextWindow}</td>
        <td>${freePill}</td>
        <td>${topFeatures}</td>
      </tr>`;
  }).join('');
}

/* ══════════════════════════════════════════════════════
   INCIDENT LOG
══════════════════════════════════════════════════════ */
function renderIncidentLog() {
  const container = document.getElementById('incidentLog');
  if (!container) return;

  const incidents = [];

  PROVIDERS.forEach(p => {
    const days = recentDays(p.backendId);
    days.forEach(d => {
      if (['degraded', 'outage'].includes(toneFor(d.status))) {
        incidents.push({
          date: d.date,
          provider: p.name,
          providerId: p.id,
          color: p.color,
          status: d.status,
          responseTime: d.avg_response_time_ms,
        });
      }
    });
  });

  if (incidents.length === 0) {
    container.innerHTML = `
      <div class="incident-empty">
        <span class="incident-empty-icon">✅</span>
        <div>
          <strong>No incidents recorded</strong>
          <p>${state.historyTransport === 'online' ? 'No incidents appear in the available observations.' : 'History is unavailable or incomplete.'}</p>
        </div>
      </div>`;
    return;
  }

  // Sort by date descending
  incidents.sort((a, b) => (b.date || '').localeCompare(a.date || ''));
  const recent = incidents.slice(0, 20);

  const notice = state.historyTransport === 'online' ? '' : '<p class="status-caveat">History unavailable · showing saved observations</p>';
  container.innerHTML = notice + recent.map(inc => {
    const cls = toneFor(inc.status) === 'outage' ? 'inc-outage' : 'inc-degraded';
    const label = labelFor(inc.status);
    const lat = inc.responseTime == null ? '' : ` · ${inc.responseTime} ms avg status response`;
    return `
      <div class="incident-row ${cls}" onclick="highlightProvider('${inc.providerId}')">
        <div class="inc-date">${inc.date || '–'}</div>
        <div class="inc-info">
          <span class="inc-provider" style="color:${inc.color}">${inc.provider}</span>
          <span class="inc-label">${label}${lat}</span>
        </div>
        <div class="inc-arrow">→</div>
      </div>`;
  }).join('');
}

// Init is called here – after ALL const declarations (BEST_FOR_CARDS etc.) are initialized.
init();
