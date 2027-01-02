import { lineChart } from './charts.js';
import { actionButton, kpi, numberField } from './controls.js';
import { MONTHS_PER_YEAR } from './cost-engine.js';
import { html } from './dom.js';
import { formatFieldValue, formatMoney, formatTotal } from './format.js';
import { explanation, labHeader, labNumber } from './lab-parts.js';
import { calculateRoi, findRoiExpenses, MINUTES_PER_HOUR, ROI_FIELDS } from './roi.js';
import { findRoiLimit } from './state.js';

const CHART_STEPS = 30;
const CHART_MARGIN = 1.6;
const SMALLEST_RANGE = 10;
const FIELDS = {
  tasks: { label: 'Tasks a month', suffix: '' },
  savedMinutes: { label: 'Saved on each task', suffix: 'min' },
  reviewMinutes: { label: 'Checking each result', suffix: 'min' },
  correctionMinutes: { label: 'Fixing each result', suffix: 'min' },
  hourlyValue: { label: 'Value of your hour', prefix: '$' },
};
const formatHours = (hours) => `${hours.toLocaleString('en-US', { maximumFractionDigits: 1 })} ${Math.abs(hours) === 1 ? 'hour' : 'hours'}`;
const formatMinutes = (minutes) => `${minutes.toLocaleString('en-US', { maximumFractionDigits: 1 })} min`;

export function roiLab(state, drafts) {
  const { roi, workingDays } = state;
  const expenses = findRoiExpenses(state);
  const cost = expenses.subscriptions + expenses.api;
  const isReady = ROI_FIELDS.every((field) => roi[field] !== null);
  return html`${labHeader('roi', 'Do your AI tools pay off?', 'Enter what you measured or estimate yourself. The result can be negative, and that is useful to know.')}
  <div class="lab-layout">
    <form class="inputs" id="roi-inputs">
      ${ROI_FIELDS.map((field) => numberField({ id: `roi-${field}`, field: 'roi', target: field, value: roi[field], limit: findRoiLimit(field), draft: drafts.get(`roi-${field}`), placeholder: 'Enter', isRow: true, ...FIELDS[field] }))}
      ${labNumber(drafts, 'working-days', 'workingDays', 'Working days a month', workingDays, 'workingDays', { id: 'roi-working-days', hasSlider: false })}
      <details id="roi-costs"><summary>${roi.subscriptionCost === null && roi.apiCost === null ? `Costs from your stack: ${formatTotal(cost, expenses.isLowerBound)}` : `Your own costs: ${formatTotal(cost, expenses.isLowerBound)}`}</summary><div class="details-body">
        ${costField('subscriptionCost', 'Subscriptions a month', roi, expenses.subscriptions, drafts)}${costField('apiCost', 'API spending a month', roi, expenses.api, drafts)}
        <p class="hint">Empty fields use your stack, after claimed credits.</p></div></details>
      ${isReady ? null : actionButton({ id: 'roi-example', action: 'roi-example', label: 'Try made-up numbers' })}
    </form>
    <div class="output" id="roi-output">${isReady ? roiResult(roi, cost, expenses.isLowerBound, workingDays) : html`<section class="empty-state" id="roi-empty"><h2>Fill in the five numbers to see a result</h2><p>We do not fill them in for you, because we cannot know how much time AI saves you.</p></section>`}
      ${explanation('roi-explanation', 'Everything here comes from your own numbers. Saved time has a value, but it is not income.', [
        { term: 'Net time', text: 'Time saved on each task, minus the time to check and fix the result.' },
        { term: 'Value of time', text: 'Net hours multiplied by the value of your hour. It is money only if you use the time for paid work.' },
        { term: 'Return', text: 'The value of time minus the cost, divided by the cost.' }])}</div>
  </div>`;
}

function costField(target, label, roi, stackCost, drafts) {
  const id = `roi-${target}`;
  return numberField({ id, field: 'roi', target, label, value: roi[target], limit: 'price', draft: drafts.get(id), prefix: '$', placeholder: formatFieldValue(Math.round(stackCost * 100) / 100), isRow: true });
}

function roiResult(roi, cost, isLowerBound, workingDays) {
  const result = calculateRoi(roi, cost, workingDays);
  const isNegative = result.netResult < 0;
  const isCostKnown = !isLowerBound;
  const costNote = isLowerBound ? 'A price is missing, so the real result is lower' : null;
  return html`<dl class="figures" id="roi-figures">
      ${kpi({ id: 'roi-net', label: 'Value of time, minus cost', text: formatMoney(result.netResult), size: 'large', tone: isNegative ? 'critical' : result.netResult > 0 ? 'good' : '', detail: costNote ?? `${formatMoney(result.netResult * MONTHS_PER_YEAR)} a year` })}
      ${kpi({ id: 'roi-hours', label: result.netHours < 0 ? 'Net time lost a month' : 'Net time saved a month', text: formatHours(Math.abs(result.netHours)), tone: result.netHours < 0 ? 'critical' : '', detail: `${formatMinutes(Math.abs(result.minutesPerDay))} a working day` })}
      ${kpi({ id: 'roi-return', label: 'Return on cost', text: result.returnPercent === null ? 'Not defined' : `${Math.round(result.returnPercent).toLocaleString('en-US')}%`, tone: result.returnPercent < 0 ? 'critical' : '', detail: result.returnPercent === null ? 'Your tools cost nothing' : isCostKnown ? 'Of the monthly cost' : 'At most' })}</dl>
    ${roi.tasks > 0 && roi.hourlyValue > 0 ? breakEvenChart(roi, cost, result) : null}
    <section class="panel" id="roi-details"><h2>The details</h2><table><caption class="visually-hidden">Details of the return calculation</caption><tbody>
      ${[
        ['Monthly cost of AI tools', formatTotal(cost, isLowerBound)],
        ['Value of net time', formatMoney(result.timeValue)],
        ['Cost of each task', result.costPerTask === null ? 'No tasks' : formatMoney(result.costPerTask)],
        ['Cost of each hour saved', result.costPerHour === null ? 'No time saved' : formatMoney(result.costPerHour)],
        ['Net hours needed to break even', result.breakEvenHours === null ? 'Needs an hourly value' : formatHours(result.breakEvenHours)],
      ].map(([label, value]) => html`<tr><th scope="row">${label}</th><td class="amount">${value}</td></tr>`)}</tbody></table></section>`;
}

function breakEvenChart(roi, cost, result) {
  const largest = Math.max(SMALLEST_RANGE, Math.ceil(Math.max(result.breakEvenMinutesPerTask, roi.savedMinutes) * CHART_MARGIN));
  const interval = Math.ceil(largest / CHART_STEPS);
  const positions = Array.from({ length: Math.ceil(largest / interval) + 1 }, (_, index) => index * interval);
  const overhead = roi.reviewMinutes + roi.correctionMinutes;
  const findValue = (minutes) => (roi.tasks * minutes * roi.hourlyValue) / MINUTES_PER_HOUR;
  const fullCost = cost + findValue(overhead);
  const isAbove = roi.savedMinutes >= result.breakEvenMinutesPerTask;
  return html`<section class="panel" id="roi-chart-panel"><h2>${isAbove ? 'You are above' : 'You are below'} the break-even point of ${formatMinutes(result.breakEvenMinutesPerTask)} saved on each task</h2>
    ${overhead > 0 ? html`<p class="hint">The cost line includes ${formatMinutes(overhead)} of checking and fixing on each task.</p>` : null}
    ${lineChart({ id: 'roi-chart', title: 'Value of saved time by minutes saved on each task', positionName: 'Minutes saved on each task', positions, formatValue: formatMoney,
      markers: [{ kind: 'even', share: result.breakEvenMinutesPerTask / positions.at(-1), label: 'Break-even' }, { kind: 'current', share: roi.savedMinutes / positions.at(-1), label: 'You' }],
      series: [{ name: 'Value of saved time', tone: 'first', values: positions.map(findValue) }, { name: overhead > 0 ? 'Tools, checking and fixing' : 'Monthly cost of AI tools', tone: 'second', values: positions.map(() => fullCost) }] })}</section>`;
}
