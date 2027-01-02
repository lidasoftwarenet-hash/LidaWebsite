import { columnChart } from './charts.js';
import { compareSnapshots } from './checkup.js';
import { actionButton, kpi, selectField, switchField } from './controls.js';
import { html } from './dom.js';
import { formatDate, formatList, formatMoney, formatTotal } from './format.js';
import { explanation, labHeader } from './lab-parts.js';
import { sourceMark } from './marks.js';
import { findProduct, nameSubscription } from './plans.js';
import { FREQUENCIES } from './state.js';

const UNCHANGED_LIMIT = 0.005;
const CHART_MINIMUM = 2;
const BYTES_PER_KILOBYTE = 1024;
const MONTH_LENGTH = 7;
const formatMonth = (month) => new Date(`${month}-01T00:00:00Z`).toLocaleDateString('en-GB', { month: 'long', year: 'numeric', timeZone: 'UTC' });
const isUnchanged = (difference) => Math.abs(difference) < UNCHANGED_LIMIT;
const nameTools = (tools) => formatList(tools.map(nameSubscription));
const describeFrequency = (frequency) => FREQUENCIES[frequency].toLowerCase();

export function checkupLab(state, drafts, view, date) {
  const { snapshots } = state;
  return html`${labHeader('checkup', 'How are your AI costs changing?', 'Save a checkup once a month. Each one is compared with the one before.')}
    <div class="output" id="checkup-output">
      ${takeCheckup(state, view, date)}
      ${snapshots.length >= CHART_MINIMUM ? changes(snapshots.at(-2), snapshots.at(-1)) : null}
      ${snapshots.length ? history(snapshots) : null}
      ${dataControls(state, view)}
      ${explanation('checkup-explanation', 'A checkup is a copy of your totals, tools and answers on one day. It is not read from your accounts.', [
        { term: 'One a month', text: 'Saving again in the same month replaces that month.' },
        { term: 'Price changes', text: 'Found by comparing the list prices this page used on both days.' },
        { term: 'Rarely used', text: 'Based only on your own answers in two checkups in a row.' }])}
    </div>`;
}

function takeCheckup(state, view, date) {
  const month = date.slice(0, MONTH_LENGTH);
  const hasStack = state.subscriptions.length + state.apiSpending.length > 0;
  const isTaken = state.snapshots.some((snapshot) => snapshot.month === month);
  const reason = state.isSample ? 'You are looking at sample data. Use your own tools to save a checkup.' : hasStack ? null : 'Add your tools first, then save a checkup.';
  return html`<section class="panel" id="checkup-take"><h2>${formatMonth(month)}</h2>
    ${reason ? html`<p>${reason}</p>${actionButton({ id: 'checkup-open-board', action: 'go-simple', label: 'Open the patch bay', style: 'primary' })}` : html`
      ${state.subscriptions.length ? html`<p class="hint">Is this still how often you use them?</p><div class="checkup-tools">${state.subscriptions.map((subscription) => html`<div class="scenario-tool">${sourceMark(subscription.productId)}${selectField({ id: `checkup-${subscription.productId}`, field: 'frequency', target: subscription.productId, label: nameSubscription(subscription), selected: subscription.frequency, options: Object.entries(FREQUENCIES).map(([value, label]) => ({ value, label })) })}</div>`)}</div>` : null}
      <div class="button-row">${actionButton({ id: 'save-snapshot', action: 'save-snapshot', label: isTaken ? 'Update this month' : 'Save this month', style: 'primary' })}
        ${switchField({ id: 'checkup-remember', field: 'remember', label: 'Remember on this device', isOn: view.isRemembered })}</div>
      ${view.isRemembered ? null : html`<p class="hint">Remembering is off, so checkups disappear when you close this tab.</p>`}`}</section>`;
}

function changes(previous, current) {
  const result = compareSnapshots(previous, current);
  const { difference, apiDifference, isComparable, added, removed, planChanges, usageChanges, priceChanges, underused, newBenefitIds } = result;
  const entries = [
    added.length ? `New: ${nameTools(added)}.` : null,
    removed.length ? `Removed: ${nameTools(removed)}.` : null,
    ...planChanges.map(({ tool, before }) => `Plan changed from ${nameSubscription(before)} to ${nameSubscription(tool)}.`),
    ...priceChanges.map(({ tool, before }) => `The list price of ${nameSubscription(tool)} went from ${formatMoney(before.listPrice)} to ${formatMoney(tool.listPrice)}.`),
    isUnchanged(apiDifference) ? null : `API spending after credits is ${formatMoney(Math.abs(apiDifference))} ${apiDifference > 0 ? 'higher' : 'lower'}.`,
    ...usageChanges.map(({ tool, before }) => `${findProduct(tool.productId).name}: from "${describeFrequency(before.frequency)}" to "${describeFrequency(tool.frequency)}".`),
    ...underused.map(({ tool }) => `You rarely used ${nameSubscription(tool)} in both checkups. It costs ${formatMoney(tool.amount)} a month.`),
    newBenefitIds.length ? `${newBenefitIds.length} new ${newBenefitIds.length === 1 ? 'benefit' : 'benefits'} to check in Simple mode.` : null,
  ].filter(Boolean);
  const text = isUnchanged(difference) ? 'The same' : `${formatMoney(Math.abs(difference))} ${difference > 0 ? 'more' : 'less'}`;
  return html`<dl class="figures" id="checkup-figures">
      ${kpi({ id: 'checkup-now', label: formatMonth(current.month), text: formatTotal(current.monthly, current.isLowerBound), size: 'large', detail: current.budget === null ? 'A month' : describeBudget(current) })}
      ${kpi({ id: 'checkup-change', label: `Since ${formatMonth(previous.month)}`, text: isComparable ? text : 'Unknown', tone: !isComparable || isUnchanged(difference) ? '' : difference > 0 ? 'warning' : 'good', detail: isComparable ? 'A month' : 'A price was missing' })}</dl>
    <section class="panel" id="checkup-changes"><h2>What changed</h2>${entries.length ? html`<ul class="change-notes">${entries.map((entry) => html`<li>${entry}</li>`)}</ul>` : html`<p>Nothing changed between these two checkups.</p>`}</section>`;
}

function describeBudget({ monthly, budget }) {
  return monthly > budget ? `${formatMoney(monthly - budget)} over budget` : `${formatMoney(budget - monthly)} under budget`;
}

function history(snapshots) {
  const months = snapshots.map(({ month }) => formatMonth(month));
  return html`<section class="panel" id="checkup-history"><h2>Your checkups</h2>
    ${snapshots.length >= CHART_MINIMUM ? columnChart({ id: 'checkup-chart', title: 'Monthly total in each checkup', positionName: 'Month', positions: months, formatValue: formatMoney, series: [{ name: 'You paid', tone: 'first', values: snapshots.map(({ monthly }) => monthly) }] }) : null}
    <table><caption class="visually-hidden">Saved checkups</caption><thead><tr><th scope="col">Month</th><th scope="col" class="amount">You paid</th><th scope="col"><span class="visually-hidden">Delete</span></th></tr></thead>
      <tbody>${snapshots.map(({ month, takenOn, monthly, isLowerBound }) => html`<tr><th scope="row">${formatMonth(month)}<span class="origin">Saved ${formatDate(takenOn)}</span></th><td class="amount">${formatTotal(monthly, isLowerBound)}</td><td class="amount">${actionButton({ id: `remove-snapshot-${month}`, action: 'remove-snapshot', target: month, label: 'Delete', accessibleName: `Delete the checkup of ${formatMonth(month)}`, style: 'link' })}</td></tr>`)}</tbody></table>
    ${actionButton({ id: 'remove-snapshots', action: 'remove-snapshots', label: 'Delete all checkups', style: 'link' })}</section>`;
}

function dataControls(state, { isRemembered, importProblem }) {
  const kilobytes = Math.max(1, Math.round(new TextEncoder().encode(JSON.stringify(state)).length / BYTES_PER_KILOBYTE));
  return html`<section class="panel" id="data-controls"><h2>Export, import and storage</h2>
    <p class="hint">Files are created on your device and are not uploaded. They contain your prices, budget and hourly value, so share them with care.</p>
    <div class="button-row">${actionButton({ id: 'export-data', action: 'export-data', label: 'Export everything' })}${actionButton({ id: 'export-report', action: 'export-report', label: 'Download a readable summary' })}
      <label class="quiet file-button" id="import-label"><input type="file" id="import-file" accept="application/json,.json" data-import${importProblem ? html` aria-invalid="true" aria-describedby="import-problem"` : null}>Import a file</label></div>
    ${importProblem ? html`<p class="problem" id="import-problem" role="alert">${importProblem}</p>` : null}
    <p class="hint" id="storage-size">${isRemembered ? `This browser stores about ${kilobytes} KB for this page.` : 'This browser stores nothing for this page.'} Importing replaces what is open here. You can undo it.</p></section>`;
}
