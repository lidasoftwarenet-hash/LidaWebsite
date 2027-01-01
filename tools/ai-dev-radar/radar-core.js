export const STORAGE_KEY = 'lida_ai_dev_radar_v1';
export const DAY = 86_400_000;
export const RADAR_DAYS = 30;
const HOUR = 3_600_000;
const EARLY_PERIOD = 48 * HOUR;
const COMPARED_VERSIONS = 5;
const MINIMUM_COMPARED_VERSIONS = 3;
const RELEASE_SOURCES = ['github_releases', 'rss_changelog'];
const INCIDENT_STATUSES = new Set(['degraded', 'partial_outage', 'major_outage']);
const NEW_VISIT_GAP = 30 * 60_000;
const VERSION_PATTERN = /^\d{1,10}\.\d{1,10}\.\d{1,10}(?:-[0-9A-Za-z.]{1,45})?$/;
const SOURCE_HOSTS = new Set(['github.com', 'github.blog', 'blog.github.com', 'cursor.com', 'www.cursor.com', 'status.claude.com', 'www.githubstatus.com']);
const DISPLAY_NAMES = { cursor: 'Grok Build (formerly Cursor)' };
const THEMES = new Set(['system', 'light', 'dark']);

export const SIGNALS = {
  too_early: { label: 'Too early to tell', tone: 'info', detail: 'Released less than 48 hours ago.' },
  superseded_quickly: { label: 'Replaced quickly', tone: 'warning', detail: 'A newer version followed within 24 hours.' },
  elevated_reports: { label: 'More reports than usual', tone: 'critical', detail: 'At least five regression reports, and at least twice the usual number.' },
  no_unusual_signal: { label: 'No unusual signal', tone: 'good', detail: 'Regression reports are within the usual range.' },
  not_enough_data: { label: 'Not enough data', tone: 'neutral', detail: 'There is no regression data to compare.' },
};

export const STATUSES = {
  operational: { label: 'Operational', tone: 'good' },
  degraded: { label: 'Degraded', tone: 'warning' },
  maintenance: { label: 'Maintenance', tone: 'info' },
  partial_outage: { label: 'Partial outage', tone: 'warning' },
  major_outage: { label: 'Major outage', tone: 'critical' },
};

export const describeSignal = (code) => SIGNALS[code] ?? SIGNALS.not_enough_data;
export const describeStatus = (status) => STATUSES[status] ?? { label: 'Unknown', tone: 'neutral' };

export function describeEvidence({ evidenceLevel, fixedInVersion }) {
  if (evidenceLevel === 'fixed' && fixedInVersion) return `Fix referenced in ${fixedInVersion}`;
  if (evidenceLevel === 'acknowledged') return 'Acknowledged by maintainers';
  if (evidenceLevel === 'reproduced') return 'Labelled as reproduced';
  return 'User report, unconfirmed';
}

export function findSafeUrl(value) {
  if (typeof value !== 'string' || !URL.canParse(value)) return null;
  const url = new URL(value);
  const isExpected = url.protocol === 'https:' && !url.username && !url.password && !url.port && SOURCE_HOSTS.has(url.hostname);
  return isExpected ? url.href : null;
}

export function normalizeVersion(value) {
  const version = String(value ?? '').trim().replace(/^(?:rust-)?v/i, '');
  return VERSION_PATTERN.test(version) ? version : null;
}

export function compareVersions(first, second) {
  const [firstCore, firstSuffix] = splitVersion(first);
  const [secondCore, secondSuffix] = splitVersion(second);
  for (let index = 0; index < firstCore.length; index++) {
    if (firstCore[index] !== secondCore[index]) return firstCore[index] - secondCore[index];
  }
  if (firstSuffix === secondSuffix) return 0;
  if (firstSuffix === null) return 1;
  if (secondSuffix === null) return -1;
  return compareSuffixes(firstSuffix.split('.'), secondSuffix.split('.'));
}

function splitVersion(version) {
  const separator = version.indexOf('-');
  const core = separator < 0 ? version : version.slice(0, separator);
  return [core.split('.').map(Number), separator < 0 ? null : version.slice(separator + 1)];
}

function compareSuffixes(first, second) {
  for (let index = 0; index < Math.max(first.length, second.length); index++) {
    if (first[index] === undefined) return -1;
    if (second[index] === undefined) return 1;
    if (first[index] === second[index]) continue;
    const areNumbers = /^\d+$/.test(first[index]) && /^\d+$/.test(second[index]);
    return areNumbers ? Number(first[index]) - Number(second[index]) : first[index] < second[index] ? -1 : 1;
  }
  return 0;
}

export const applyDisplayNames = (tools) => tools.map((tool) => ({ ...tool, name: DISPLAY_NAMES[tool.id] ?? tool.name }));
export const shortenName = (name) => name.replace(/^(?:OpenAI|GitHub|Google) | (?:Code|CLI)$| \(formerly .+\)$/g, '');

export const supportsVersions = (tool) => tool.coverage.releases === 'versioned';

export function countVersionsBehind(installed, releases) {
  const stable = releases.filter(({ version, isPrerelease }) => version && !isPrerelease);
  const count = stable.filter(({ version }) => compareVersions(version, installed) > 0).length;
  const isLowerBound = count > 0 && count === stable.length;
  return { count, isLowerBound };
}

export function describeDistance({ count, isLowerBound }) {
  if (count === 0) return 'Up to date';
  return `${isLowerBound ? 'At least ' : ''}${count} ${count === 1 ? 'release' : 'releases'} behind`;
}

const isStable = ({ version, isPrerelease }) => Boolean(version) && !isPrerelease;

export function findTypicalReports(version, releases) {
  const stable = releases.filter(isStable);
  const index = stable.findIndex((release) => release.version === version);
  if (index < 0) return null;
  const counts = stable.slice(index + 1, index + 1 + COMPARED_VERSIONS)
    .map(({ signal }) => signal?.regressionReports)
    .filter((count) => typeof count === 'number')
    .sort((first, second) => first - second);
  if (counts.length < MINIMUM_COMPARED_VERSIONS) return null;
  const middle = Math.floor(counts.length / 2);
  const median = counts.length % 2 === 1 ? counts[middle] : (counts[middle - 1] + counts[middle]) / 2;
  return { median, versionCount: counts.length };
}

function findAlternative(tool, installed, releases) {
  return releases.filter(isStable).find(({ version, signal }) => signal?.code === 'no_unusual_signal'
    && compareVersions(version, tool.latestRelease.version) < 0
    && (installed === null || compareVersions(version, installed) > 0)) ?? null;
}

export function decideUpdate({ tool, installed, releases = [], now }) {
  const latest = tool.latestRelease;
  if (!latest) {
    return { tone: 'neutral', title: 'No release data yet', action: 'Check the official release page for now.',
      reasons: ['Radar has not collected a release for this tool.'] };
  }
  if (!supportsVersions(tool)) {
    return { tone: 'neutral', title: 'Read the changelog first', action: 'Look for changes to the features you use before you update.',
      reasons: [`${tool.name} publishes changelog entries without version numbers, so Radar cannot compare versions.`] };
  }
  const isBehind = installed === null || compareVersions(installed, latest.version) < 0;
  if (!isBehind) return describeCurrentVersion(tool, installed);

  const verdict = decideForSignal(tool, installed, releases, now);
  const installedSignal = releases.find(({ version }) => version === installed)?.signal?.code;
  if (installedSignal === 'elevated_reports') {
    verdict.reasons.push(`Your version ${installed} also has more regression reports than usual.`);
  }
  if (tool.sources.some(({ type, isStale }) => isStale && type.startsWith('github_'))) {
    verdict.reasons.push('Radar has not checked this tool recently, so newer information may exist.');
  }
  return verdict;
}

function describeCurrentVersion(tool, installed) {
  const { version } = tool.latestRelease;
  if (compareVersions(installed, version) > 0) {
    return { tone: 'good', title: 'You are ahead of stable', action: 'No update is needed.',
      reasons: [`The latest stable version is ${version}.`] };
  }
  if (tool.signal.code === 'elevated_reports') {
    return { tone: 'warning', title: 'Up to date, with reported problems',
      action: 'If something broke after you updated, compare it with the known issues below.',
      reasons: [`${version} has ${describeReports(tool.signal)}, which is more than usual.`] };
  }
  return { tone: 'good', title: 'You are up to date', action: 'No update is needed.', reasons: [`${version} is the latest stable version.`] };
}

function decideForSignal(tool, installed, releases, now) {
  const { version, publishedAt } = tool.latestRelease;
  switch (tool.signal.code) {
    case 'elevated_reports': {
      const alternative = findAlternative(tool, installed, releases);
      return { tone: 'critical', title: 'Hold off on this update',
        action: alternative
          ? `If you need to update now, ${alternative.version} is the newest version with no unusual signal.`
          : `Wait for the next release, unless you need a fix in ${version}.`,
        reasons: [`${version} has ${describeReports(tool.signal)}, which is more than usual.`,
          'These are user reports and may not be confirmed.'] };
    }
    case 'too_early': {
      const reviewAt = Date.parse(publishedAt) + EARLY_PERIOD;
      if (reviewAt <= now) {
        return { tone: 'info', title: 'Check again later today', action: `Update sooner only if you need a fix in ${version}.`,
          reasons: [`${version} is now more than 48 hours old, but Radar has not evaluated it again yet.`] };
      }
      return { tone: 'info', title: `Wait until ${formatDateTime(reviewAt)}`, action: `Update sooner only if you need a fix in ${version}.`,
        reasons: [`${version} is less than 48 hours old, so there has been little time for problems to be reported.`] };
    }
    case 'no_unusual_signal':
      return { tone: 'good', title: 'Update when convenient', action: `Read the release notes, then update to ${version}.`,
        reasons: [`${version} has ${describeReports(tool.signal)}, which is within the usual range.`] };
    case 'superseded_quickly':
      return { tone: 'warning', title: 'Skip this version', action: 'Look for a newer release and update to that instead.',
        reasons: [`${version} was replaced within 24 hours.`] };
    default:
      return { tone: 'neutral', title: 'Read the release notes first',
        action: `Update to ${version} if you need a change in it and can go back to your current version.`,
        reasons: [tool.signal.regressionReports === null
          ? `Radar has no regression count for ${version}, so it cannot tell whether problems are unusual.`
          : `${version} has ${describeReports(tool.signal)}, but there are too few earlier versions to compare it with.`] };
  }
}

const isIncident = (status) => INCIDENT_STATUSES.has(status);
const hasCollected = (tool, types) => tool.sources.some(({ type, lastSuccessAt }) => types.includes(type) && lastSuccessAt !== null);
const hasStale = (tools, types) => tools.some(({ sources }) => sources.some(({ type, isStale }) => isStale && types.includes(type)));

export function summarizeTools(tools) {
  const counted = tools.filter(({ signal }) => typeof signal.regressionReports === 'number');
  const withStatus = tools.filter(({ serviceStatus }) => serviceStatus && STATUSES[serviceStatus.status]);
  return {
    toolCount: tools.length,
    versionedCount: tools.filter(supportsVersions).length,
    issueTrackerCount: tools.filter(({ coverage }) => coverage.issues === 'public_tracker').length,
    releases: { coveredCount: tools.filter((tool) => hasCollected(tool, RELEASE_SOURCES)).length, isStale: hasStale(tools, RELEASE_SOURCES) },
    regressions: { total: counted.reduce((sum, { signal }) => sum + signal.regressionReports, 0), coveredCount: counted.length,
      isStale: hasStale(counted, ['github_issues']) },
    incidents: { total: withStatus.filter(({ serviceStatus }) => isIncident(serviceStatus.status)).length, coveredCount: withStatus.length,
      isStale: hasStale(withStatus, ['service_status']) },
  };
}

export function findRecentIncidents(entries, since) {
  return entries.filter(({ status, occurredAt, endedAt }) =>
    isIncident(status) && (endedAt === null || Date.parse(occurredAt) >= since || Date.parse(endedAt) >= since));
}

export function isWithinDay(value, now) {
  const age = now - Date.parse(value);
  return age >= 0 && age < DAY;
}

export function describeReports({ regressionReports }) {
  if (regressionReports === null) return 'an unknown number of regression reports';
  return `${regressionReports} regression ${regressionReports === 1 ? 'report' : 'reports'}`;
}

export function readPreferences(storage) {
  let stored = null;
  try {
    stored = JSON.parse(storage.getItem(STORAGE_KEY));
  } catch {
    stored = null;
  }
  const source = stored && typeof stored === 'object' ? stored : {};
  const installed = source.installed && typeof source.installed === 'object' ? source.installed : {};
  return {
    followed: Array.isArray(source.followed) ? [...new Set(source.followed.filter((id) => typeof id === 'string'))] : [],
    installed: Object.fromEntries(Object.entries(installed).filter(([, version]) => normalizeVersion(version) === version)),
    includePrerelease: source.includePrerelease === true,
    theme: THEMES.has(source.theme) ? source.theme : 'system',
    lastSeenAt: Number.isFinite(source.lastSeenAt) ? source.lastSeenAt : null,
    baselineAt: Number.isFinite(source.baselineAt) ? source.baselineAt : null,
  };
}

export function savePreferences(storage, preferences) {
  try {
    storage.setItem(STORAGE_KEY, JSON.stringify(preferences));
    return true;
  } catch {
    return false;
  }
}

export function startVisit(preferences, now) {
  const { lastSeenAt, baselineAt } = preferences;
  const isKnown = lastSeenAt !== null && lastSeenAt <= now;
  const isNewVisit = isKnown && now - lastSeenAt >= NEW_VISIT_GAP;
  return { ...preferences, lastSeenAt: now, baselineAt: isNewVisit ? lastSeenAt : isKnown ? baselineAt : null };
}

export function findRadarRadius(publishedAt, now) {
  const age = Math.max(0, now - Date.parse(publishedAt)) / DAY;
  return Math.min(1, Math.log1p(age) / Math.log1p(RADAR_DAYS));
}

export function findAxisMaximum(values) {
  const largest = Math.max(4, ...values);
  const magnitude = 10 ** Math.floor(Math.log10(largest));
  return [1, 2, 4, 5, 8, 10].map((step) => step * magnitude).find((candidate) => candidate >= largest);
}

const RELATIVE_UNITS = [['year', 365 * DAY], ['month', 30 * DAY], ['day', DAY], ['hour', HOUR], ['minute', 60_000]];
const relativeFormat = new Intl.RelativeTimeFormat('en', { numeric: 'auto' });

const dateFormat = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
const dateTimeFormat = new Intl.DateTimeFormat('en-GB', { weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });

export const formatDate = (value) => dateFormat.format(new Date(value));
export const formatDateTime = (value) => dateTimeFormat.format(new Date(value));

export function formatAge(value, now) {
  const difference = (typeof value === 'number' ? value : Date.parse(value)) - now;
  const unit = RELATIVE_UNITS.find(([, size]) => Math.abs(difference) >= size);
  return unit ? relativeFormat.format(Math.trunc(difference / unit[1]), unit[0]) : 'just now';
}
