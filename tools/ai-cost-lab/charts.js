import { html } from './dom.js';
import { formatAxis, formatNumber } from './format.js';

const PLOT_WIDTH = 600;
const PLOT_HEIGHT = 260;
const GRID_LINES = 4;
const NICE_STEPS = [1, 1.2, 1.5, 2, 2.5, 3, 4, 5, 6, 8, 10];
const MAXIMUM_BARS = 75;
const MAXIMUM_TABLE_ROWS = 25;
const TICK_INTERVALS = 4;
const PERCENT = 100;
const registeredCharts = new Map();

function findNiceMaximum(largest) {
  if (largest <= 0) return 1;
  const roughStep = largest / GRID_LINES;
  const magnitude = 10 ** Math.floor(Math.log10(roughStep));
  return NICE_STEPS.find((candidate) => candidate * magnitude >= roughStep) * magnitude * GRID_LINES;
}

const formatPosition = (position) => (typeof position === 'number' ? formatNumber(position) : position);
const findHorizontal = (index, count) => (count > 1 ? (index / (count - 1)) * PLOT_WIDTH : PLOT_WIDTH / 2);
const findVertical = (value, maximum) => PLOT_HEIGHT - (value / maximum) * PLOT_HEIGHT;

export function lineChart({ markers = [], ...chart }) {
  const maximum = findNiceMaximum(Math.max(...chart.series.flatMap(({ values }) => values)));
  const createPath = (values) => values.map((value, index) => `${index === 0 ? 'M' : 'L'}${findHorizontal(index, values.length).toFixed(2)} ${findVertical(value, maximum).toFixed(2)}`).join('');
  const shapes = chart.series.map(({ values, tone, isFilled }) => html`${isFilled ? html`<path class="area" data-tone="${tone}" d="${createPath(values)}L${PLOT_WIDTH} ${PLOT_HEIGHT}L0 ${PLOT_HEIGHT}Z"></path>` : null}<path class="line" data-tone="${tone}" d="${createPath(values)}" vector-effect="non-scaling-stroke"></path>`);
  const ends = chart.series.map(({ values, tone }) => html`<span class="end-dot" data-tone="${tone}" style="bottom:${(values.at(-1) / maximum) * 100}%"></span>`);
  return chartFrame({ ...chart, kind: 'line', maximum, shapes, overlay: html`${ends}${markers.map(({ share, label, kind }) => html`<div class="marker" data-kind="${kind}" data-side="${share > 0.5 ? 'left' : 'right'}" style="left:${share * 100}%"><span>${label}</span></div>`)}` });
}

export function columnChart(chart) {
  const interval = Math.ceil(chart.positions.length / MAXIMUM_BARS);
  const indexes = chart.positions.map((_, index) => index).filter((index) => index % interval === 0);
  const series = chart.series.map((entry) => ({ ...entry, values: indexes.map((index) => entry.values[index]) }));
  const positions = indexes.map((index) => chart.positions[index]);
  const maximum = findNiceMaximum(Math.max(...positions.map((_, index) => series.reduce((sum, { values }) => sum + values[index], 0))));
  const slot = PLOT_WIDTH / positions.length;
  const shapes = positions.map((_, index) => {
    let base = PLOT_HEIGHT;
    return series.map(({ values, tone }) => {
      const height = (values[index] / maximum) * PLOT_HEIGHT;
      base -= height;
      return html`<rect data-tone="${tone}" x="${(index * slot + slot * 0.12).toFixed(2)}" y="${base.toFixed(2)}" width="${(slot * 0.76).toFixed(2)}" height="${height.toFixed(2)}"></rect>`;
    });
  });
  return chartFrame({ ...chart, kind: 'column', series, positions, maximum, shapes });
}

function chartFrame({ id, title, series, positions, positionName, formatValue, hasTotal, differenceName, hasEndValues, kind, maximum, shapes, overlay }) {
  registeredCharts.set(id, { series, positions, positionName, formatValue, hasTotal, differenceName, kind, maximum });
  const gridValues = Array.from({ length: GRID_LINES + 1 }, (_, index) => (maximum / GRID_LINES) * index);
  return html`<figure class="chart" id="${id}">
    <figcaption class="visually-hidden">${title}</figcaption>
    ${series.length > 1 ? html`<ul class="legend">${series.map(({ name, tone, values }) => html`<li><span class="legend-key" data-tone="${tone}" data-kind="${kind}" aria-hidden="true"></span>${name}${hasEndValues ? html` <strong>${formatValue(values.at(-1))}</strong>` : null}</li>`)}</ul>` : null}
    <div class="plot" id="${id}-plot" tabindex="0" role="group" aria-label="${title}. Use the left and right arrow keys to read values." data-chart="${id}">
      ${gridValues.map((value) => html`<div class="grid-line" style="bottom:${(value / maximum) * 100}%"><span>${formatAxis(value)}</span></div>`)}
      <svg viewBox="0 0 ${PLOT_WIDTH} ${PLOT_HEIGHT}" preserveAspectRatio="none" aria-hidden="true">${shapes}</svg>
      ${overlay}
      <div class="reader" id="${id}-reader" data-unmanaged hidden></div>
      <p class="visually-hidden" id="${id}-announcement" aria-live="polite" data-unmanaged></p>
    </div>
    <div class="positions" aria-hidden="true">${listTickIndexes(positions.length).map((index) => html`<span style="left:${findShare(index, positions.length, kind) * 100}%">${formatPosition(positions[index])}</span>`)}</div><p class="axis-name" aria-hidden="true">${positionName}</p>
    <details id="${id}-table"><summary>Show as a table</summary><div class="table-scroll" tabindex="0" role="region" aria-label="${title}, table"><table>
      <thead><tr><th scope="col">${positionName}</th>${series.map(({ name }) => html`<th scope="col" class="amount">${name}</th>`)}</tr></thead>
      <tbody>${listTableIndexes(positions.length).map((index) => html`<tr><th scope="row">${positions[index]}</th>${series.map(({ values }) => html`<td class="amount">${formatValue(values[index])}</td>`)}</tr>`)}</tbody>
    </table></div></details>
  </figure>`;
}

function findShare(index, count, kind) {
  return kind === 'column' ? (index + 0.5) / count : findHorizontal(index, count) / PLOT_WIDTH;
}

function listTickIndexes(count) {
  const step = Math.max(1, Math.ceil((count - 1) / TICK_INTERVALS));
  const indexes = Array.from({ length: Math.ceil(count / step) }, (_, tick) => tick * step);
  const remaining = count - 1 - indexes.at(-1);
  if (remaining === 0) return indexes;
  return remaining > step / 2 ? [...indexes, count - 1] : [...indexes.slice(0, -1), count - 1];
}

function listTableIndexes(count) {
  const interval = Math.ceil(count / MAXIMUM_TABLE_ROWS);
  const indexes = Array.from({ length: Math.ceil(count / interval) }, (_, index) => index * interval);
  return indexes.at(-1) === count - 1 ? indexes : [...indexes, count - 1];
}

const createSpan = (className, text) => Object.assign(document.createElement('span'), { className, textContent: text });

function createReaderDot(tone, share) {
  const dot = createSpan('reader-dot', '');
  dot.dataset.tone = tone;
  dot.style.bottom = `${share * 100}%`;
  return dot;
}

export function showChartValue(plot, requestedIndex) {
  const { series, positions, positionName, formatValue, hasTotal, differenceName, kind, maximum } = registeredCharts.get(plot.dataset.chart);
  const index = Math.min(positions.length - 1, Math.max(0, requestedIndex));
  const percent = findShare(index, positions.length, kind) * 100;
  const rows = series.map(({ name, tone, values }) => ({ name, tone, text: formatValue(values[index]) }));
  if (hasTotal) rows.push({ name: 'Total', tone: '', text: formatValue(series.reduce((sum, { values }) => sum + values[index], 0)) });
  if (differenceName && series.length > 1) rows.push({ name: differenceName, tone: '', text: `${Math.round((1 - series[0].values[index] / series[1].values[index]) * PERCENT)}%` });
  const reader = plot.querySelector('.reader');
  const panel = createSpan('reader-panel', '');
  panel.append(createSpan('reader-title', typeof positions[index] === 'number' ? `${positionName} ${formatNumber(positions[index])}` : positions[index]), ...rows.map(({ name, tone, text }) => {
    const row = createSpan('reader-row', '');
    const key = createSpan('legend-key', '');
    key.dataset.tone = tone;
    row.append(key, createSpan('', name), createSpan('reader-value', text));
    return row;
  }));
  reader.replaceChildren(...(kind === 'line' ? series.map(({ tone, values }) => createReaderDot(tone, values[index] / maximum)) : []), panel);
  reader.style.left = `${percent}%`;
  reader.classList.toggle('opens-left', percent > 50);
  reader.hidden = false;
  plot.dataset.index = index;
  return [`${positionName} ${positions[index]}`, ...rows.map(({ name, text }) => `${name}: ${text}`)].join(', ');
}

export function hideChartValue(plot) {
  plot.querySelector('.reader').hidden = true;
}

export function findPointerIndex(plot, clientX) {
  const { positions, kind } = registeredCharts.get(plot.dataset.chart);
  const box = plot.getBoundingClientRect();
  const share = (clientX - box.left) / box.width;
  return kind === 'column' ? Math.floor(share * positions.length) : Math.round(share * (positions.length - 1));
}

export function stackedBar(segments, scale = 1) {
  const total = segments.reduce((sum, { amount }) => sum + amount, 0);
  if (total <= 0) return null;
  return html`<div class="stacked-bar" aria-hidden="true" style="width:${scale * 100}%">${segments.filter(({ amount }) => amount > 0).map(({ amount, tone, tool, isApi }) =>
    html`<span class="${isApi ? 'is-api' : ''}" data-tone="${tone ?? ''}" data-tool="${tool ?? ''}" style="flex-grow:${amount / total}"></span>`)}</div>`;
}
