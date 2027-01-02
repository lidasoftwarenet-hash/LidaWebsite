import { html } from './dom.js';

const PLOT_WIDTH = 600;
const PLOT_HEIGHT = 220;
const GRID_LINES = 4;
const NICE_STEPS = [1, 2, 2.5, 5, 10];
const registeredCharts = new Map();

function findNiceMaximum(largest) {
  if (largest <= 0) return 1;
  const roughStep = largest / GRID_LINES;
  const magnitude = 10 ** Math.floor(Math.log10(roughStep));
  const step = NICE_STEPS.find((candidate) => candidate * magnitude >= roughStep) * magnitude;
  return step * GRID_LINES;
}

const findHorizontal = (index, count) => (count > 1 ? (index / (count - 1)) * PLOT_WIDTH : PLOT_WIDTH / 2);

export function lineChart({ id, title, series, positions, positionName, formatValue }) {
  const maximum = findNiceMaximum(Math.max(...series.flatMap(({ values }) => values)));
  registeredCharts.set(id, { series, positions, positionName, formatValue, maximum });
  const gridValues = Array.from({ length: GRID_LINES + 1 }, (_, index) => (maximum / GRID_LINES) * index);
  const createPath = (values) => values.map((value, index) =>
    `${index === 0 ? 'M' : 'L'}${findHorizontal(index, values.length).toFixed(2)} ${(PLOT_HEIGHT - (value / maximum) * PLOT_HEIGHT).toFixed(2)}`).join('');
  return html`<figure class="chart" id="${id}">
    <figcaption>${title}</figcaption>
    ${series.length > 1 ? html`<ul class="legend">${series.map(({ name, tone }) => html`<li><span class="legend-line" data-tone="${tone}" aria-hidden="true"></span>${name}</li>`)}</ul>` : null}
    <div class="plot" id="${id}-plot" tabindex="0" role="group" aria-label="${title}. Use the left and right arrow keys to read values." data-chart="${id}">
      ${gridValues.map((value) => html`<div class="grid-line" style="bottom:${(value / maximum) * 100}%"><span>${formatValue(value)}</span></div>`)}
      <svg viewBox="0 0 ${PLOT_WIDTH} ${PLOT_HEIGHT}" preserveAspectRatio="none" aria-hidden="true">${series.map(({ values, tone }) => html`<path data-tone="${tone}" d="${createPath(values)}" vector-effect="non-scaling-stroke"></path>`)}</svg>
      <div class="reader" id="${id}-reader" data-unmanaged hidden></div>
      <p class="visually-hidden" id="${id}-announcement" aria-live="polite" data-unmanaged></p>
    </div>
    <div class="positions" aria-hidden="true"><span>${positionName} ${positions[0]}</span><span>${positionName} ${positions.at(-1)}</span></div>
    <details id="${id}-table"><summary>Show as a table</summary><div class="table-scroll" tabindex="0" role="region" aria-label="${title}, table"><table>
      <thead><tr><th scope="col">${positionName}</th>${series.map(({ name }) => html`<th scope="col" class="amount">${name}</th>`)}</tr></thead>
      <tbody>${listTableIndexes(positions.length).map((index) => html`<tr><th scope="row">${positions[index]}</th>${series.map(({ values }) => html`<td class="amount">${formatValue(values[index])}</td>`)}</tr>`)}</tbody>
    </table></div></details>
  </figure>`;
}

const MAXIMUM_TABLE_ROWS = 25;

function listTableIndexes(count) {
  const interval = Math.ceil(count / MAXIMUM_TABLE_ROWS);
  const indexes = Array.from({ length: Math.ceil(count / interval) }, (_, index) => index * interval);
  return indexes.at(-1) === count - 1 ? indexes : [...indexes, count - 1];
}

export function showChartValue(plot, requestedIndex) {
  const { series, positions, positionName, formatValue } = registeredCharts.get(plot.dataset.chart);
  const index = Math.min(positions.length - 1, Math.max(0, requestedIndex));
  const percent = (findHorizontal(index, positions.length) / PLOT_WIDTH) * 100;
  const reader = plot.querySelector('.reader');
  const lines = [`${positionName} ${positions[index]}`, ...series.map(({ name, values }) => `${name}: ${formatValue(values[index])}`)];
  reader.replaceChildren(...lines.map((text) => Object.assign(document.createElement('span'), { textContent: text })));
  reader.style.left = `${percent}%`;
  reader.classList.toggle('opens-left', percent > 50);
  reader.hidden = false;
  plot.dataset.index = index;
  return lines.join(', ');
}

export function hideChartValue(plot) {
  plot.querySelector('.reader').hidden = true;
}

export function findPointerIndex(plot, clientX) {
  const { positions } = registeredCharts.get(plot.dataset.chart);
  const box = plot.getBoundingClientRect();
  return Math.round(((clientX - box.left) / box.width) * (positions.length - 1));
}

export function stackedBar(segments) {
  const total = segments.reduce((sum, { amount }) => sum + amount, 0);
  if (total <= 0) return null;
  return html`<div class="stacked-bar" aria-hidden="true">${segments.filter(({ amount }) => amount > 0).map(({ amount, tone, tool, isApi }) =>
    html`<span class="${isApi ? 'is-api' : ''}" data-tone="${tone ?? ''}" data-tool="${tool ?? ''}" style="flex-grow:${amount / total}"></span>`)}</div>`;
}
