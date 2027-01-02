import { html, render } from './dom.js';
import { formatDate } from './format.js';

export const SITE_ADDRESS = 'www.lidasoftware.online';
export const PAPERS = { a4: { label: 'A4', size: 'A4' }, letter: { label: 'US Letter', size: 'letter' } };
const MINIMUM_ROWS = 2;
const MINIMUM_LAST_ROWS = 2;
const SAFETY = 2;

const sumHeights = (heights) => heights.reduce((sum, height) => sum + height, 0);

function findOpeningHeight(measures, index) {
  const measure = measures[index];
  if (!measure) return 0;
  const own = measure.rows ? measure.frame + sumHeights(measure.rows.slice(0, MINIMUM_ROWS)) : measure.height;
  return measure.keepsNext ? own + findOpeningHeight(measures, index + 1) : own;
}

function countFittingRows({ rows, frame, lastRows = MINIMUM_LAST_ROWS }, start, available) {
  let used = frame;
  let end = start;
  while (end < rows.length && used + rows[end] <= available) used += rows[end++];
  const lastBreak = rows.length - lastRows;
  if (end < rows.length && end > lastBreak && lastBreak - start >= MINIMUM_ROWS) return lastBreak;
  return Math.max(end, start + 1);
}

export function paginate(measures, capacity) {
  const pages = [[]];
  let available = capacity;
  const startPage = () => {
    pages.push([]);
    available = capacity;
  };
  measures.forEach((measure, index) => {
    if (findOpeningHeight(measures, index) > available && pages.at(-1).length > 0) startPage();
    if (!measure.rows) {
      pages.at(-1).push({ index });
      available -= measure.height;
      return;
    }
    let start = 0;
    while (start < measure.rows.length) {
      const end = countFittingRows(measure, start, available);
      pages.at(-1).push({ index, start, end });
      available -= measure.frame + sumHeights(measure.rows.slice(start, end));
      start = end;
      if (start < measure.rows.length) startPage();
    }
  });
  return pages;
}

function showBlock(block, { start = 0, end } = {}) {
  if (block.kind === 'block') return html`<div class="report-block">${block.content}</div>`;
  const { columns, rows } = block;
  const showCell = (cell, index) => (index === 0 ? html`<th scope="row">${cell}</th>` : html`<td class="${columns[index].isAmount ? 'amount' : ''}">${cell}</td>`);
  return html`<div class="report-block"><table><colgroup>${columns.map(({ width }) => html`<col style="width:${width}%">`)}</colgroup><thead><tr>${columns.map(({ label, isAmount }) => html`<th scope="col" class="${isAmount ? 'amount' : ''}">${label}</th>`)}</tr></thead>
    <tbody>${rows.slice(start, end).map(({ cells, isTotal }) => html`<tr class="${isTotal ? 'is-total' : ''}">${cells.map(showCell)}</tr>`)}</tbody></table></div>`;
}

function sheet(content, { title, date, paper, isSample }, number, count) {
  return html`<article class="sheet" data-paper="${paper}"><p class="sheet-header"><span>${title}</span><span>${formatDate(date)}</span></p><div class="sheet-body">${content}</div>
    <p class="sheet-footer"><span>${SITE_ADDRESS}${isSample ? ', demonstration data' : ''}</span><span>Page ${number} of ${count}</span></p></article>`;
}

function measureBlocks(area, blocks) {
  const elements = area.querySelectorAll('.report-block');
  return blocks.map(({ kind, keepsNext, rows: entries }, index) => {
    const { height } = elements[index].getBoundingClientRect();
    if (kind === 'block') return { height, keepsNext };
    const rows = [...elements[index].querySelectorAll('tbody tr')].map((row) => row.getBoundingClientRect().height);
    return { height, rows, frame: height - sumHeights(rows), lastRows: Math.max(MINIMUM_LAST_ROWS, entries.filter(({ isTotal }) => isTotal).length + 1) };
  });
}

export function layOutReport(area, blocks, details) {
  render(area, sheet(blocks.map((block) => showBlock(block)), details, 1, 1));
  const capacity = area.querySelector('.sheet-body').clientHeight - SAFETY;
  const pages = paginate(measureBlocks(area, blocks), capacity);
  const sheets = pages.map((entries, index) => sheet(entries.map((entry) => showBlock(blocks[entry.index], entry)), details, index + 1, pages.length));
  render(area, html`<style>@page { size: ${PAPERS[details.paper].size}; margin: 0; }</style>${sheets}`);
  return sheets;
}
