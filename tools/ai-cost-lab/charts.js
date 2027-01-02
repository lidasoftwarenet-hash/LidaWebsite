import { html } from './dom.js';

const PLOT_WIDTH = 600;
const PLOT_HEIGHT = 260;
const GRID_LINES = 4;
const NICE_STEPS = [1, 1.5, 2, 2.5, 3, 4, 5, 6, 8, 10];
const MAXIMUM_BARS = 75;
const MAXIMUM_TABLE_ROWS = 25;
const registeredCharts = new Map();

function findNiceMaximum(largest) {
  if (largest <= 0) return 1;
  const roughStep = largest / GRID_LINES;
  const magnitude = 10 ** Math.floor(Math.log10(roughStep));
  return NICE_STEPS.find((candidate) => candidate * magnitude >= roughStep) * magnitude * GRID_LINES;
}

const findHorizontal = (index, count) => (count > 1 ? (index / (count - 1)) * PLOT_WIDTH : PLOT_WIDTH / 2);
const findVertical = (value, maximum) => PLOT_HEIGHT - (value / maximum) * PLOT_HEIGHT;

export function lineChart({ marker, ...chart }) {
  const maximum = findNiceMaximum(Math.max(...chart.series.flatMap(({ values }) => values)));
  const createPath = (values) => values.map((value, index) => `${index === 0 ? 'M' : 'L'}${findHorizontal(index, values.length).toFixed(2)} ${findVertical(value, maximum).toFixed(2)}`).join('');
  const shapes = chart.series.map(({ values, tone, isFilled }) => html`${isFilled ? html`<path class="area" data-tone="${tone}" d="${createPath(values)}L${PLOT_WIDTH} ${PLOT_HEIGHT}L0 ${PLOT_HEIGHT}Z"></path>` : null}<path class="line" data-tone="${tone}" d="${createPath(values)}" vector-effect="non-scaling-stroke"></path>`);
  const ends = chart.series.map(({ values, tone }) => html`<span class="end-dot" data-tone="${tone}" style="bottom:${(values.at(-1) / maximum) * 100}%"></span>`);
  return chartFrame({ ...chart, kind: 'line', maximum, shapes, overlay: html`${ends}${marker ? html`<div class="marker" data-side="${marker.share > 0.5 ? 'left' : 'right'}" style="left:${marker.share * 100}%"><span>${marker.label}</span></div>` : null}` });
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

function chartFrame({ id, title, series, positions, positionName, formatValue, hasTotal, kind, maximum, shapes, overlay }) {
  registeredCharts.set(id, { series, positions, positionName, formatValue, hasTotal, kind });
  const gridValues = Array.from({ length: GRID_LINES + 1 }, (_, index) => (maximum / GRID_LINES) * index);
  return html`<figure class="chart" id="${id}">
    <figcaption class="visually-hidden">${title}</figcaption>
    ${series.length > 1 ? html`<ul class="legend">${series.map(({ name, tone }) => html`<li><span class="legend-key" data-tone="${tone}" data-kind="${kind}" aria-hidden="true"></span>${name}</li>`)}</ul>` : null}
    <div class="plot" id="${id}-plot" tabindex="0" role="group" aria-label="${title}. Use the left and right arrow keys to read values." data-chart="${id}">
      ${gridValues.map((value) => html`<div class="grid-line" style="bottom:${(value / maximum) * 100}%"><span>${formatValue(value)}</span></div>`)}
      <svg viewBox="0 0 ${PLOT_WIDTH} ${PLOT_HEIGHT}" preserveAspectRatio="none" aria-hidden="true">${shapes}</svg>
      ${overlay}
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

function listTableIndexes(count) {
  const interval = Math.ceil(count / MAXIMUM_TABLE_ROWS);
  const indexes = Array.from({ length: Math.ceil(count / interval) }, (_, index) => index * interval);
  return indexes.at(-1) === count - 1 ? indexes : [...indexes, count - 1];
}

const createSpan = (className, text) => Object.assign(document.createElement('span'), { className, textContent: text });

export function showChartValue(plot, requestedIndex) {
  const { series, positions, positionName, formatValue, hasTotal, kind } = registeredCharts.get(plot.dataset.chart);
  const index = Math.min(positions.length - 1, Math.max(0, requestedIndex));
  const percent = kind === 'column' ? ((index + 0.5) / positions.length) * 100 : (findHorizontal(index, positions.length) / PLOT_WIDTH) * 100;
  const rows = series.map(({ name, tone, values }) => ({ name, tone, text: formatValue(values[index]) }));
  if (hasTotal) rows.push({ name: 'Total', tone: '', text: formatValue(series.reduce((sum, { values }) => sum + values[index], 0)) });
  const reader = plot.querySelector('.reader');
  const panel = createSpan('reader-panel', '');
  panel.append(createSpan('reader-title', `${positionName} ${positions[index]}`), ...rows.map(({ name, tone, text }) => {
    const row = createSpan('reader-row', '');
    const key = createSpan('legend-key', '');
    key.dataset.tone = tone;
    row.append(key, createSpan('', name), createSpan('reader-value', text));
    return row;
  }));
  reader.replaceChildren(panel);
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
