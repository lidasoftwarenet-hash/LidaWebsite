import { html } from './dom.js';
import { formatFieldValue } from './format.js';
import { icon } from './icons.js';

export const joinAttribute = (name, value) => (value ? html` ${name}="${value}"` : null);

export function segmentedControl({ id, field = id, target, legend, options, selected, isLegendHidden = false, hasIconsOnly = false }) {
  return html`<fieldset class="segments${hasIconsOnly ? ' is-compact' : ''}" id="${id}">
    <legend class="${isLegendHidden ? 'visually-hidden' : ''}">${legend}</legend>
    <div class="segments-track">${options.map(({ value, label, iconName }) => html`<label class="segment" id="${id}-${value}-label"${hasIconsOnly ? joinAttribute('title', label) : null}>
      <input type="radio" name="${id}" id="${id}-${value}" value="${value}" data-field="${field}"${joinAttribute('data-target', target)}${value === selected ? html` checked` : null}>
      <span>${iconName ? icon(iconName) : null}<span class="${hasIconsOnly ? 'visually-hidden' : ''}">${label}</span></span></label>`)}</div>
  </fieldset>`;
}

const selectOption = ({ value, label }, selected) => html`<option value="${value}"${value === selected ? html` selected` : null}>${label}</option>`;

export function selectField({ id, field, target, label, options, selected, isLabelHidden = false }) {
  return html`<div class="field" id="${id}-field">
    <label for="${id}" class="${isLabelHidden ? 'visually-hidden' : ''}">${label}</label>
    <span class="select"><select id="${id}" data-field="${field}"${joinAttribute('data-target', target)}>${options.map((option) => (option.group ? html`<optgroup label="${option.group}">${option.options.map((member) => selectOption(member, selected))}</optgroup>` : selectOption(option, selected)))}</select>${icon('choose')}</span>
  </div>`;
}

export function numberField({ id, field, target, label, value, limit, draft, prefix, suffix, hint, placeholder, slider, isRow = false }) {
  const problem = draft?.problem;
  const describedBy = [problem ? `${id}-problem` : null, hint ? `${id}-hint` : null].filter(Boolean).join(' ');
  return html`<div class="field${slider || isRow ? ' is-row' : ''}" id="${id}-field">
    <label for="${id}">${label}</label>
    <div class="number${problem ? ' has-problem' : ''}">${prefix ? html`<span aria-hidden="true">${prefix}</span>` : null}<input
      type="text" inputmode="${limit === 'priceChange' ? 'text' : 'decimal'}" autocomplete="off" id="${id}" data-field="${field}" data-limit="${limit}"${joinAttribute('data-target', target)}${joinAttribute('placeholder', placeholder)}${joinAttribute('aria-describedby', describedBy)}${problem ? html` aria-invalid="true"` : null}
      value="${draft ? draft.text : value === null ? '' : formatFieldValue(value)}">${suffix ? html`<span aria-hidden="true">${suffix}</span>` : null}</div>
    ${slider ? html`<input type="range" class="slider" id="${id}-slider" min="0" max="${slider.steps}" value="${slider.position}" aria-label="${label}" aria-valuetext="${slider.text}" data-slider="${slider.name}" data-field="${field}"${joinAttribute('data-target', target)} style="--filled:${(slider.position / slider.steps) * 100}%">` : null}
    ${problem ? html`<p class="problem" id="${id}-problem">${problem}</p>` : null}
    ${hint ? html`<p class="hint" id="${id}-hint">${hint}</p>` : null}
  </div>`;
}

export function textField({ id, field, target, label, value, maximumLength, placeholder, problem }) {
  return html`<div class="field" id="${id}-field"><label for="${id}">${label}</label>
    <div class="number${problem ? ' has-problem' : ''}"><input type="text" autocomplete="off" id="${id}" data-field="${field}"${joinAttribute('data-target', target)}${joinAttribute('placeholder', placeholder)} maxlength="${maximumLength}"${problem ? html` aria-invalid="true" aria-describedby="${id}-problem"` : null} value="${value}"></div>
    ${problem ? html`<p class="problem" id="${id}-problem">${problem}</p>` : null}</div>`;
}

export function switchField({ id, field, target, label, isOn, isDisabled = false, describedBy }) {
  return html`<label class="switch" id="${id}-label"><input type="checkbox" role="switch" id="${id}" data-field="${field}"${joinAttribute('data-target', target)}${joinAttribute('aria-describedby', describedBy)}${isOn ? html` checked` : null}${isDisabled ? html` disabled` : null}><span class="switch-track" aria-hidden="true"></span><span>${label}</span></label>`;
}

export function actionButton({ id, action, target, label, accessibleName, style = 'quiet', iconName }) {
  return html`<button type="button" class="${style}" id="${id}" data-action="${action}"${joinAttribute('data-target', target)}${joinAttribute('aria-label', accessibleName)}>${iconName ? icon(iconName) : null}${label}</button>`;
}

export function sourceLink(url, label = 'Source') {
  return html`<a href="${url}" target="_blank" rel="noopener noreferrer">${label}<span class="visually-hidden"> (opens in a new tab)</span></a>`;
}

export function kpi({ id, label, amount, text, detail, tone, size }) {
  return html`<div class="kpi" id="${id}" data-tone="${tone ?? ''}" data-size="${size ?? ''}"><dt>${label}</dt><dd><span class="kpi-value"${amount === undefined ? null : html` data-amount="${amount}"`}>${text}</span>${detail ? html`<span class="kpi-detail">${detail}</span>` : null}</dd></div>`;
}
