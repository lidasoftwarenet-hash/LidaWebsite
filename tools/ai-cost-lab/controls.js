import { html } from './dom.js';

export const ACTIVE_LABS = {
  agent: 'Agent Lab',
  token: 'Token Lab',
  subscription: 'Subscription Lab',
  scenario: 'Scenario Lab',
};

const joinAttribute = (name, value) => (value ? html` ${name}="${value}"` : null);

export function segmentedControl({ id, legend, options, selected, isLegendHidden = false }) {
  return html`<fieldset class="segments" id="${id}">
    <legend class="${isLegendHidden ? 'visually-hidden' : ''}">${legend}</legend>
    <div class="segments-track">${options.map(({ value, label }) => html`<label class="segment" id="${id}-${value}-label">
      <input type="radio" name="${id}" id="${id}-${value}" value="${value}" data-field="${id}"${value === selected ? html` checked` : null}>
      <span>${label}</span></label>`)}</div>
  </fieldset>`;
}

export function selectField({ id, field, target, label, options, selected, isLabelHidden = false }) {
  return html`<div class="field" id="${id}-field">
    <label for="${id}" class="${isLabelHidden ? 'visually-hidden' : ''}">${label}</label>
    <select id="${id}" data-field="${field}"${joinAttribute('data-target', target)}>${options.map((option) => html`<option value="${option.value}"${option.value === selected ? html` selected` : null}>${option.label}</option>`)}</select>
  </div>`;
}

export function numberField({ id, field, target, label, value, limit, draft, prefix, suffix, hint, placeholder }) {
  const problem = draft?.problem;
  const describedBy = [problem ? `${id}-problem` : null, hint ? `${id}-hint` : null].filter(Boolean).join(' ');
  return html`<div class="field" id="${id}-field">
    <label for="${id}">${label}</label>
    <div class="number${problem ? ' has-problem' : ''}">${prefix ? html`<span aria-hidden="true">${prefix}</span>` : null}<input
      type="text" inputmode="${limit === 'priceChange' ? 'text' : 'decimal'}" autocomplete="off" id="${id}" data-field="${field}" data-limit="${limit}"${joinAttribute('data-target', target)}${joinAttribute('placeholder', placeholder)}${joinAttribute('aria-describedby', describedBy)}${problem ? html` aria-invalid="true"` : null}
      value="${draft ? draft.text : value ?? ''}">${suffix ? html`<span aria-hidden="true">${suffix}</span>` : null}</div>
    ${problem ? html`<p class="problem" id="${id}-problem">${problem}</p>` : null}
    ${hint ? html`<p class="hint" id="${id}-hint">${hint}</p>` : null}
  </div>`;
}

export function switchField({ id, field, target, label, isOn }) {
  return html`<label class="switch" id="${id}-label"><input type="checkbox" role="switch" id="${id}" data-field="${field}"${joinAttribute('data-target', target)}${isOn ? html` checked` : null}><span class="switch-track" aria-hidden="true"></span><span>${label}</span></label>`;
}

export function actionButton({ id, action, target, label, accessibleName, style = 'quiet' }) {
  return html`<button type="button" class="${style}" id="${id}" data-action="${action}"${joinAttribute('data-target', target)}${joinAttribute('aria-label', accessibleName)}>${label}</button>`;
}

export function sourceLink(url, label = 'Source') {
  return html`<a href="${url}" target="_blank" rel="noopener noreferrer">${label}<span class="visually-hidden"> (opens in a new tab)</span></a>`;
}
