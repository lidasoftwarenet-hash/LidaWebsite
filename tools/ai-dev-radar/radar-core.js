export const STORAGE_KEY = 'lida_ai_dev_radar_v1';
export const DAY = 86_400_000;
export const RADAR_DAYS = 30;
const HOUR = 3_600_000;
const NEW_VISIT_GAP = 30 * 60_000;
const VERSION_PATTERN = /^\d{1,10}\.\d{1,10}\.\d{1,10}(?:-[0-9A-Za-z.]{1,45})?$/;
const SOURCE_HOSTS = new Set(['github.com', 'github.blog', 'cursor.com', 'www.cursor.com', 'status.claude.com', 'www.githubstatus.com']);
const THEMES = new Set(['system', 'light', 'dark']);

export const SIGNALS = {
  too_early: { label: 'Too early to tell', tone: 'info', detail: 'Released less than 48 hours ago.' },
  superseded_quickly: { label: 'Replaced quickly', tone: 'warning', detail: 'A newer version followed within 24 hours.' },
  elevated_reports: { label: 'More reports than usual', tone: 'critical', detail: 'At least five regression reports, and twice the usual number.' },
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

export function decideUpdate({ tool, installed, installedSignal = null, now }) {
  const latest = tool.latestRelease;
  if (!latest) return { tone: 'neutral', title: 'No release data yet', reasons: ['Radar has not collected a release for this tool.'] };
  if (!supportsVersions(tool)) {
    return { tone: 'neutral', title: 'Check the changelog', reasons: [
      `${tool.name} publishes changelog entries without version data that Radar can compare.`] };
  }

  const isBehind = installed === null || compareVersions(installed, latest.version) < 0;
  if (!isBehind) {
    const isLatest = compareVersions(installed, latest.version) === 0;
    const reasons = [isLatest ? `${latest.version} is the latest stable version.` : `The latest stable version is ${latest.version}.`];
    if (isLatest && tool.signal.code === 'elevated_reports') {
      reasons.push(`${describeReports(tool.signal)} name this version. Check the known issues if something broke.`);
      return { tone: 'warning', title: 'Up to date, with reported problems', reasons };
    }
    return { tone: 'good', title: isLatest ? 'You are up to date' : 'You are ahead of stable', reasons };
  }

  const verdict = decideForSignal(tool, latest, now);
  if (installedSignal === 'elevated_reports' && tool.signal.code !== 'elevated_reports') {
    verdict.reasons.push(`Your version ${installed} has more regression reports than usual, which is a reason to move on.`);
  }
  if (tool.sources.some(({ type, isStale }) => isStale && type.startsWith('github_'))) {
    verdict.reasons.push('Radar has not checked this tool recently, so newer information may exist.');
  }
  return verdict;
}

function decideForSignal(tool, latest, now) {
  const age = Math.max(0, now - Date.parse(latest.publishedAt));
  switch (tool.signal.code) {
    case 'elevated_reports':
      return { tone: 'critical', title: 'Consider waiting', reasons: [
        `${describeReports(tool.signal)} name ${latest.version}, which is more than usual.`,
        'These are user reports and may not be confirmed.'] };
    case 'too_early': {
      const hours = Math.max(1, Math.round(age / HOUR));
      return { tone: 'info', title: 'Wait a little, if you can', reasons: [
        `${latest.version} is ${hours} ${hours === 1 ? 'hour' : 'hours'} old. Problems usually need time to be reported.`] };
    }
    case 'no_unusual_signal':
      return { tone: 'good', title: 'Reasonable to update', reasons: [
        `Regression reports for ${latest.version} are within the usual range.`] };
    case 'superseded_quickly':
      return { tone: 'warning', title: 'Check for a newer version', reasons: [`${latest.version} was replaced within 24 hours.`] };
    default:
      return { tone: 'neutral', title: 'Your call', reasons: [
        'Radar does not have enough regression data to judge this version.',
        'Read the release notes before you update.'] };
  }
}

export function describeReports({ regressionReports }) {
  if (regressionReports === null) return 'An unknown number of regression reports';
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

export function formatAge(value, now) {
  const difference = (typeof value === 'number' ? value : Date.parse(value)) - now;
  const unit = RELATIVE_UNITS.find(([, size]) => Math.abs(difference) >= size);
  return unit ? relativeFormat.format(Math.trunc(difference / unit[1]), unit[0]) : 'just now';
}
