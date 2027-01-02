import { verified as MODEL_PRICES_VERIFIED } from '../ai-selector/data.js';
import { CACHE_RULES_VERIFIED } from './cache-rules.js';
import { calculateStack } from './cost-engine.js';
import { formatList, formatMoney, formatNumber } from './format.js';
import { findSourceName } from './marks.js';
import { CATALOG_VERIFIED } from './plans.js';
import { isCalendarDate, sanitizeState, SCHEMA_VERSION } from './state.js';

export const EXPORT_FORMAT = 'lida-ai-cost-lab';
export const MAXIMUM_FILE_BYTES = 1_000_000;
export const TOO_LARGE = 'This file is too large to be an AI Cost Lab backup.';
const VERSION_LENGTH = 10;
const CATALOGS = [
  { field: 'planPricesVerified', name: 'Plan prices', now: CATALOG_VERIFIED },
  { field: 'modelPricesVerified', name: 'Model prices', now: MODEL_PRICES_VERIFIED },
  { field: 'cacheRulesVerified', name: 'Cache rules', now: CACHE_RULES_VERIFIED },
];

const readDate = (date) => (isCalendarDate(date) ? date : null);
const isGroup = (value) => typeof value === 'object' && value !== null;

export function createExport(state, date) {
  const catalogs = Object.fromEntries(CATALOGS.map(({ field, now }) => [field, now]));
  return JSON.stringify({ format: EXPORT_FORMAT, schemaVersion: SCHEMA_VERSION, exportedOn: date, ...catalogs, state }, null, 2);
}

export function readExport(text) {
  const reject = (problem) => ({ state: null, problem });
  if (new TextEncoder().encode(text).length > MAXIMUM_FILE_BYTES) return reject(TOO_LARGE);
  let source;
  try {
    source = JSON.parse(text);
  } catch (error) {
    if (error instanceof SyntaxError) return reject('This file is not valid JSON. It may be damaged or cut off.');
    throw error;
  }
  if (source?.format !== EXPORT_FORMAT || !isGroup(source.state)) return reject('This file is not an AI Cost Lab backup.');
  if (source.schemaVersion !== SCHEMA_VERSION || source.state.schemaVersion !== SCHEMA_VERSION) return reject(`This file uses version ${String(source.schemaVersion).slice(0, VERSION_LENGTH)}. This page reads version ${SCHEMA_VERSION}.`);
  const state = sanitizeState(source.state);
  const catalogs = Object.fromEntries(CATALOGS.map(({ field }) => [field, readDate(source[field])]));
  return { state, problem: null, exportedOn: readDate(source.exportedOn), catalogs, isComplete: keepsEveryValue(source.state, state), stack: calculateStack(state) };
}

function keepsEveryValue(original, accepted) {
  if (!isGroup(original) || !isGroup(accepted)) return original === accepted;
  const names = Object.keys(accepted);
  return names.length === Object.keys(original).length && names.every((name) => Object.hasOwn(original, name) && keepsEveryValue(original[name], accepted[name]));
}

export function findCatalogChanges({ catalogs }) {
  return CATALOGS.filter(({ field, now }) => catalogs[field] && catalogs[field] !== now).map(({ field, name, now }) => ({ name, previous: catalogs[field], now }));
}

export function describeContents({ subscriptions, apiSpending, scenarios, snapshots, team, customPrices, budget }) {
  const nameAll = (names) => (names.length > 0 ? formatList(names) : 'None');
  return [
    { name: 'Tools', text: nameAll(subscriptions.map(({ productId }) => findSourceName(productId))) },
    { name: 'API spending', text: nameAll(apiSpending.map(({ provider }) => provider)) },
    { name: 'Budget', text: budget === null ? 'None' : `${formatMoney(budget)} a month` },
    { name: 'Scenarios', text: formatNumber(scenarios.length) },
    { name: 'Monthly checkups', text: formatNumber(snapshots.length) },
    { name: 'Team plans', text: formatNumber(team.plans.length) },
    { name: 'Models with your own prices', text: formatNumber(Object.keys(customPrices).length) },
  ];
}
