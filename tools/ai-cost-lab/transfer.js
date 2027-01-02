import { calculateStack, estimateAgentRun, findModel, MONTHS_PER_YEAR, applyScenario } from './cost-engine.js';
import { findBenefits } from './findings.js';
import { formatEstimate, formatMoney, formatNumber, formatTotal } from './format.js';
import { CATALOG_VERIFIED } from './plans.js';
import { sanitizeState, SCHEMA_VERSION } from './state.js';

export const EXPORT_FORMAT = 'lida-ai-cost-lab';
export const MAXIMUM_FILE_BYTES = 1_000_000;

export function createExport(state, date) {
  return JSON.stringify({ format: EXPORT_FORMAT, schemaVersion: SCHEMA_VERSION, exportedOn: date, planPricesVerified: CATALOG_VERIFIED, state }, null, 2);
}

export function readExport(text) {
  const reject = (problem) => ({ state: null, problem });
  if (new TextEncoder().encode(text).length > MAXIMUM_FILE_BYTES) return reject('This file is too large to be an AI Cost Lab export.');
  let source;
  try {
    source = JSON.parse(text);
  } catch (error) {
    if (error instanceof SyntaxError) return reject('This file is not valid JSON.');
    throw error;
  }
  if (source?.format !== EXPORT_FORMAT || typeof source.state !== 'object' || source.state === null) return reject('This file is not an AI Cost Lab export.');
  if (source.schemaVersion !== SCHEMA_VERSION || source.state.schemaVersion !== SCHEMA_VERSION) return reject(`This file uses version ${String(source.schemaVersion).slice(0, 10)}. This page reads version ${SCHEMA_VERSION}.`);
  return { state: sanitizeState(source.state), problem: null };
}

export function createReport(state, date) {
  const current = calculateStack(state);
  const { run, cacheProblem, contextProblem, subagentProblem } = estimateAgentRun(state.session, date, state.customPrices);
  const hasSessionCost = run.cost !== null && !contextProblem && !subagentProblem;
  const kinds = { documented: 'list price', entered: 'entered by you', unknown: 'price missing', claimed: 'credit you claimed' };
  const lines = [
    '# AI cost summary', '', `Created on ${date} with LiDa AI Cost Lab. US dollars before tax. Plan prices checked on ${CATALOG_VERIFIED}.`, '',
    '## What you pay a month', '',
    ...current.lines.map(({ label, amount, kind, payer }) => `- ${label}: ${amount === null ? 'unknown' : formatMoney(amount)} (${kinds[kind]}${payer === 'employer' ? ', paid by your employer' : ''})`),
    `- **You pay: ${formatTotal(current.monthly, current.isLowerBound)} a month, ${formatTotal(current.monthly * MONTHS_PER_YEAR, current.isLowerBound)} over 12 months at this rate**`,
  ];
  const benefits = findBenefits(state);
  if (benefits.length > 0) lines.push('', '## Benefits to check', '', ...benefits.map(({ title, detail }) => `- ${title}. ${detail}`));
  if (state.scenarios.length > 0) {
    lines.push('', '## Scenarios', '', ...state.scenarios.map((scenario) => {
      const costs = calculateStack(applyScenario(state, scenario));
      return `- ${scenario.name}: ${formatTotal(costs.monthly, costs.isLowerBound)} a month`;
    }));
  }
  if (state.snapshots.length > 0) lines.push('', '## Monthly checkups', '', ...state.snapshots.map(({ month, monthly, isLowerBound }) => `- ${month}: ${formatTotal(monthly, isLowerBound)}`));
  lines.push('', '## Assumptions', '',
    `- Agent session: ${formatNumber(state.session.calls)} calls on ${findModel(state.session.modelId).name}, ${hasSessionCost ? `estimated at ${formatEstimate(run.cost)}${cacheProblem ? ' without caching' : ''}` : 'cost unknown'}.`,
    '- Estimates use list prices or prices you entered. They are not a bill.',
    '- Plan limits are mostly unpublished, so this summary does not say how much work a plan allows.', '');
  return lines.join('\n');
}
