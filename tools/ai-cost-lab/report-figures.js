import { html } from './dom.js';
import { formatAxis, formatEstimate, formatNumber, formatTotal } from './format.js';
import { findToolColor } from './marks.js';

const WIDTH = 680;
const ROW = 40;
const BOX_HEIGHT = 32;
const TOOL_WIDTH = 284;
const WORK_X = 456;
const LABEL_LENGTH = 28;
const LINE_STYLES = { active: '', uncertain: '2 5' };
const API_DASH = '9 5';
const PLOT = { left: 52, top: 10, width: 616, height: 150 };
const GRID_LINES = 3;
const TOTAL_HEIGHT = 196;

const shorten = (label) => (label.length > LABEL_LENGTH ? `${label.slice(0, LABEL_LENGTH - 1).trimEnd()}…` : label);

export function stackDiagram(sources, coverage) {
  const height = Math.max(sources.length, coverage.length) * ROW;
  const findCenter = (index) => index * ROW + BOX_HEIGHT / 2 + 2;
  const links = coverage.flatMap(({ sourceId, status }, workIndex) => {
    const toolIndex = sources.findIndex(({ id }) => id === sourceId);
    return toolIndex < 0 ? [] : [{ sourceId, status, from: findCenter(toolIndex), to: findCenter(workIndex), isApi: sources[toolIndex].type === 'api' }];
  });
  const middle = (TOOL_WIDTH + WORK_X) / 2;
  return html`<svg class="report-diagram" viewBox="0 0 ${WIDTH} ${height}" role="img" aria-label="Diagram of your tools and the work connected to each one">
    ${links.map(({ sourceId, status, from, to, isApi }) => html`<path class="link-line" data-tool="${findToolColor(sourceId)}" stroke-dasharray="${LINE_STYLES[status] || (isApi ? API_DASH : 'none')}" d="M${TOOL_WIDTH} ${from}C${middle} ${from} ${middle} ${to} ${WORK_X} ${to}"></path>`)}
    ${sources.map(({ id, label, amount }, index) => html`<g data-tool="${findToolColor(id)}"><rect class="box" x="1" y="${index * ROW + 2}" width="${TOOL_WIDTH - 1}" height="${BOX_HEIGHT}" rx="6"></rect><rect class="strip" x="1" y="${index * ROW + 2}" width="6" height="${BOX_HEIGHT}" rx="2"></rect>
      <text x="17" y="${findCenter(index) + 4}">${shorten(label)}</text><text class="value" x="${TOOL_WIDTH - 10}" y="${findCenter(index) + 4}">${formatTotal(amount ?? 0, amount === null)}</text></g>`)}
    ${coverage.map(({ name, sourceName }, index) => html`<g><rect class="box" x="${WORK_X}" y="${index * ROW + 2}" width="${WIDTH - WORK_X - 1}" height="${BOX_HEIGHT}" rx="6"></rect><text x="${WORK_X + 14}" y="${findCenter(index) + 4}">${name}</text>${sourceName ? null : html`<text class="value" x="${WIDTH - 11}" y="${findCenter(index) + 4}">No tool</text>`}</g>`)}
  </svg><p class="basis">Amounts are a month. Dashed lines are API spending. Dotted lines are work that no official page confirms.</p>`;
}

export function totalsChart(series) {
  const maximum = Math.max(...series.flatMap(({ values }) => values));
  const count = series[0].values.length;
  if (count < 2 || maximum <= 0) return null;
  const findX = (index) => PLOT.left + (index / (count - 1)) * PLOT.width;
  const findY = (value) => PLOT.top + PLOT.height - (value / maximum) * PLOT.height;
  const grid = Array.from({ length: GRID_LINES + 1 }, (_, index) => (maximum / GRID_LINES) * index);
  return html`<p class="report-legend">${series.map(({ name, tone, values }) => html`<span><i data-tone="${tone}"></i>${name}, ${formatEstimate(values.at(-1))}</span>`)}</p>
    <svg class="report-plot" viewBox="0 0 ${WIDTH} ${TOTAL_HEIGHT}" role="img" aria-label="Running total of one session, call by call">
    ${grid.map((value) => html`<line x1="${PLOT.left}" x2="${PLOT.left + PLOT.width}" y1="${findY(value)}" y2="${findY(value)}"></line><text class="value" x="${PLOT.left - 8}" y="${findY(value) + 4}">${formatAxis(Math.round(value * 100) / 100)}</text>`)}
    ${series.map(({ tone, values }) => html`<path data-tone="${tone}" d="${values.map((value, index) => `${index === 0 ? 'M' : 'L'}${findX(index).toFixed(1)} ${findY(value).toFixed(1)}`).join('')}"></path>`)}
    <text x="${PLOT.left}" y="${TOTAL_HEIGHT - 16}">Call 1</text><text class="value" x="${PLOT.left + PLOT.width}" y="${TOTAL_HEIGHT - 16}">Call ${formatNumber(count)}</text></svg>`;
}
