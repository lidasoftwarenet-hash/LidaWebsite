import { actionButton, segmentedControl, switchField, textField } from './controls.js';
import { html } from './dom.js';
import { formatDate, formatMoney, formatNumber, formatTotal } from './format.js';
import { icon } from './icons.js';
import { createReportData, listReportSections } from './report-data.js';
import { createDefaultTitle } from './report-document.js';
import { PAPERS } from './report-pages.js';
import { listSpreadsheets } from './spreadsheets.js';
import { describeContents, findCatalogChanges } from './transfer.js';

const REPORT_TITLE_LENGTH = 80;
const PREVIEW_ROWS = 20;
const FORMATS = { report: 'PDF report', spreadsheet: 'CSV spreadsheet', backup: 'JSON backup' };

export function openExportCenter(state, date) {
  const data = createReportData(state, date);
  const sections = listReportSections(data);
  const spreadsheets = listSpreadsheets(data);
  return { data, sections, spreadsheets, format: 'report', title: '', paper: 'a4', sectionIds: sections.filter(({ isSuggested }) => isSuggested).map(({ id }) => id), spreadsheetId: spreadsheets[0]?.id ?? null,
    sheets: [], incoming: null, importProblem: null, feedback: null };
}

export const hasReport = ({ sections, sectionIds }) => sections.length > 1 && sectionIds.length > 0;
export const findReportTitle = ({ title, data }) => title.trim() || createDefaultTitle(data);

export function exportDialog(center, isRemembered) {
  const { format, incoming, feedback } = center;
  const content = incoming ? importPreview(center, isRemembered) : { report: reportPanel, spreadsheet: spreadsheetPanel, backup: backupPanel }[format](center);
  return html`<dialog class="model-dialog export-dialog" id="export-dialog" aria-labelledby="export-dialog-title">
    <header class="export-header"><h2 id="export-dialog-title">${incoming ? 'Check this backup before you open it' : 'Export your AI stack'}</h2>
      ${incoming ? null : segmentedControl({ id: 'export-format', legend: 'File format', isLegendHidden: true, options: Object.entries(FORMATS).map(([value, label]) => ({ value, label })), selected: format })}
      <button type="button" class="icon-button" id="close-export" data-action="close-export" aria-label="Close">${icon('close')}</button></header>
    <div class="export-body" id="export-body-${incoming ? 'import' : format}">${content.body}</div>
    <footer class="export-footer"><p class="hint">${icon('lock')}<span>${incoming ? 'The file was read on your device. Nothing was uploaded.' : 'Created on your device and never uploaded. The file contains your financial numbers, so share it with care.'}</span></p>
      <p class="export-feedback" id="export-feedback" role="status">${feedback}</p>
      <div class="button-row">${content.actions}</div></footer></dialog>`;
}

const emptyExport = (text) => ({ body: html`<section class="empty-state export-empty" id="export-empty"><h3>Nothing to export yet</h3><p>${text}</p></section>`, actions: null });
const sampleNote = ({ data }) => (data.isSample ? html`<p class="hint" id="export-sample">This is the sample stack, so the file is marked as a demonstration.</p>` : null);

function reportPanel(center) {
  const { sections, sectionIds, paper, title, sheets, data } = center;
  if (sections.length < 2) return emptyExport('Add a tool, fill in the ROI Lab or plan a team. Then you can create a report.');
  return {
    body: html`<form class="export-options" id="export-options">
        ${textField({ id: 'report-title', field: 'report-title', label: 'Report title (optional)', value: title, maximumLength: REPORT_TITLE_LENGTH, placeholder: createDefaultTitle(data) })}
        ${segmentedControl({ id: 'report-paper', legend: 'Paper', options: Object.entries(PAPERS).map(([value, { label }]) => ({ value, label })), selected: paper })}
        <fieldset class="option-list" id="report-sections"><legend>Include</legend>${sections.map(({ id, name }) => switchField({ id: `section-${id}`, field: 'report-section', target: id, label: name, isOn: sectionIds.includes(id) }))}</fieldset>
        ${sampleNote(center)}</form>
      <div class="report-preview" id="report-preview" tabindex="0" role="region" aria-label="Report preview, ${sheets.length} ${sheets.length === 1 ? 'page' : 'pages'}">${hasReport(center) ? sheets.map((page) => html`<div class="sheet-frame">${page}</div>`) : html`<p class="hint">Choose at least one part to include.</p>`}</div>`,
    actions: hasReport(center) ? html`<p class="hint">In the print window, choose Save as PDF.</p>${actionButton({ id: 'print-report', action: 'print-report', label: 'Print / Save as PDF', style: 'primary' })}` : null,
  };
}

function spreadsheetPanel(center) {
  const { spreadsheets, spreadsheetId } = center;
  const selected = spreadsheets.find(({ id }) => id === spreadsheetId);
  if (!selected) return emptyExport('Add a tool or plan a team. Then you can download a spreadsheet.');
  const { name, columns, rows } = selected;
  return {
    body: html`<form class="export-options" id="export-options"><fieldset class="choice-list" id="spreadsheet-choice"><legend>Choose a file</legend>${spreadsheets.map(({ id, name: label, basis, rows: entries }) => html`<label class="choice" id="spreadsheet-${id}-label">
        <input type="radio" name="spreadsheet" id="spreadsheet-${id}" value="${id}" data-field="spreadsheet"${id === spreadsheetId ? html` checked` : null}><span>${label}</span><span class="hint">${basis}, ${formatNumber(entries.length)} ${entries.length === 1 ? 'row' : 'rows'}</span></label>`)}</fieldset>
        <p class="hint">Opens in Excel and Google Sheets. Amounts are plain numbers in US dollars. An unknown price is an empty cell, never zero.</p>${sampleNote(center)}</form>
      <div class="table-preview" id="table-preview-${spreadsheetId}" tabindex="0" role="region" aria-label="Preview of ${name}"><table><thead><tr>${columns.map((label) => html`<th scope="col">${label}</th>`)}</tr></thead>
        <tbody>${rows.slice(0, PREVIEW_ROWS).map((cells) => html`<tr>${cells.map((cell) => html`<td class="${typeof cell === 'number' ? 'amount' : ''}">${typeof cell === 'number' ? formatNumber(cell) : cell}</td>`)}</tr>`)}</tbody></table>
        ${rows.length > PREVIEW_ROWS ? html`<p class="hint">Showing ${PREVIEW_ROWS} of ${formatNumber(rows.length)} rows.</p>` : null}</div>`,
    actions: actionButton({ id: 'download-spreadsheet', action: 'download-spreadsheet', label: 'Download CSV', accessibleName: `Download CSV: ${name}`, style: 'primary' }),
  };
}

function backupPanel(center) {
  const { data, importProblem } = center;
  return {
    body: html`<section class="backup-part" id="backup-export"><h3>Save a backup</h3><p>Everything you entered: tools, prices, labs, scenarios and checkups. You can open it again here, also in another browser.</p>
        <dl class="facts">${describeContents(data.state).map(({ name, text }) => html`<div><dt>${name}</dt><dd>${text}</dd></div>`)}</dl>${sampleNote(center)}</section>
      <section class="backup-part" id="backup-import"><h3>Open a backup</h3><p>You see what is in the file first. Nothing changes until you confirm.</p>
        <label class="quiet file-button" id="import-label"><input type="file" id="import-file" accept="application/json,.json" data-import${importProblem ? html` aria-invalid="true" aria-describedby="import-problem"` : null}>Choose a backup file</label>
        ${importProblem ? html`<p class="problem" id="import-problem" role="alert">${importProblem}</p>` : null}</section>`,
    actions: actionButton({ id: 'download-backup', action: 'download-backup', label: 'Download backup', style: 'primary' }),
  };
}

const describeMonthly = ({ monthly, isLowerBound, lines }) => (lines.length > 0 ? formatTotal(monthly, isLowerBound) : formatMoney(0));

function importPreview({ data, incoming }, isRemembered) {
  const { state, exportedOn, isComplete } = incoming;
  const current = describeContents(data.state);
  const notes = [
    state.isSample ? 'This backup contains the sample stack, not real spending.' : null,
    isComplete ? null : 'Some values were missing, unknown or not valid. They were left out or replaced with defaults.',
    ...findCatalogChanges(incoming).map(({ name, previous, now }) => `${name} were checked on ${formatDate(previous)} when this file was made. This page uses ${formatDate(now)}, so totals can differ.`),
    isRemembered ? 'This browser remembers your stack, so the backup also replaces the saved copy.' : 'Opening a backup does not turn on saving in this browser.',
  ].filter(Boolean);
  return {
    body: html`<section class="import-preview" id="import-preview"><p>${exportedOn ? `Backup from ${formatDate(exportedOn)}.` : 'This backup has no valid date.'} It replaces everything you have open here.</p>
      <table><caption class="visually-hidden">What is open now and what is in the file</caption><thead><tr><th scope="col">Content</th><th scope="col">Open now</th><th scope="col">In the file</th></tr></thead>
        <tbody><tr><th scope="row">You pay a month</th><td>${describeMonthly(data.stack)}</td><td>${describeMonthly(incoming.stack)}</td></tr>${describeContents(state).map(({ name, text }, index) => html`<tr><th scope="row">${name}</th><td>${current[index].text}</td><td>${text}</td></tr>`)}</tbody></table>
      <ul class="import-notes">${notes.map((text) => html`<li>${text}</li>`)}</ul></section>`,
    actions: html`${actionButton({ id: 'cancel-import', action: 'cancel-import', label: 'Keep what is open' })}${actionButton({ id: 'confirm-import', action: 'confirm-import', label: 'Replace with this backup', style: 'primary' })}`,
  };
}
