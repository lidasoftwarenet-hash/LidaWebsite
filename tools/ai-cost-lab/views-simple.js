import { stackedBar } from './charts.js';
import { actionButton, numberField, sourceLink, switchField } from './controls.js';
import { calculateStack, MONTHS_PER_YEAR } from './cost-engine.js';
import { html } from './dom.js';
import { findBenefits, reviewSubscriptions } from './findings.js';
import { formatDate, formatList, formatMoney, formatPrice, formatTotal } from './format.js';
import { findToolColor, isApiSource, sourceMark } from './marks.js';

const SHOWN_OVERLAPS = 3;
const NAMED_TOOLS = 3;
const KIND_LABELS = { documented: 'List price', entered: 'Entered by you', unknown: 'Not in the total yet', claimed: 'Credit you claimed' };

export function simpleResults(state, drafts) {
  if (state.pull || state.subscriptions.length + state.apiSpending.length === 0) return null;
  const benefits = findBenefits(state);
  const hasFindings = benefits.length > 0 || state.subscriptions.length > 1;
  return html`<div class="results${hasFindings ? '' : ' is-single'}" id="results">${benefits.length ? benefitsSection(benefits) : null}${statementSection(state, drafts)}${state.subscriptions.length > 1 ? overlapSection(state) : null}</div>`;
}

function benefitsSection(benefits) {
  return html`<section class="benefits" id="benefits"><h2>Money already in your plans</h2>
    <ul>${benefits.map((benefit) => html`<li class="benefit" id="benefit-${benefit.id.replace(':', '-')}" data-status="${benefit.status}">
      ${sourceMark(benefit.productId)}<div><h3>${benefit.title}</h3><p>${benefit.detail}</p>
      ${benefit.canClaim ? switchField({ id: `claim-${benefit.productId}`, field: 'claim', target: benefit.productId, label: 'I have claimed this credit', isOn: benefit.status === 'applied' }) : null}
      <details id="terms-${benefit.id.replace(':', '-')}"><summary>Conditions</summary><p>${benefit.terms} ${sourceLink(benefit.sourceUrl, 'Official terms')}</p></details></div>
    </li>`)}</ul></section>`;
}

function statementSection(state, drafts) {
  const stack = calculateStack(state);
  const personalLines = stack.lines.filter(({ payer, amount }) => payer === 'me' && amount > 0);
  return html`<section class="statement" id="statement"><h2>${state.isSample ? 'Sample statement' : 'Your statement'}</h2>
    ${stackedBar(personalLines.map(({ id, amount }) => ({ amount, tool: findToolColor(id), isApi: isApiSource(id) })))}
    <table><caption class="visually-hidden">Monthly cost of each item</caption>
      <thead><tr><th scope="col">Item</th><th scope="col" class="amount">A month</th></tr></thead>
      <tbody>${stack.lines.map((line) => html`<tr><th scope="row"><span class="line-name">${line.payer === 'me' && line.amount !== 0 ? html`<span class="swatch${line.amount === null ? ' is-unpriced' : isApiSource(line.id) ? ' is-api' : ''}" data-tool="${findToolColor(line.id)}" aria-hidden="true"></span>` : null}${line.label}</span><span class="origin">${describeOrigin(line)}</span></th><td class="amount">${line.amount === null ? html`<span class="missing">Price missing</span>` : formatPrice(line.amount)}</td></tr>`)}</tbody>
      <tfoot><tr><th scope="row">You pay${stack.isLowerBound && stack.monthly > 0 ? ', at least' : ''}</th><td class="amount">${formatTotal(stack.monthly, stack.isLowerBound)}</td></tr>
        <tr><th scope="row">Over 12 months at this rate</th><td class="amount">${formatTotal(stack.monthly * MONTHS_PER_YEAR, stack.isLowerBound)}</td></tr></tfoot></table>
    <div class="budget">${numberField({ id: 'budget', field: 'budget', label: 'Monthly budget', value: state.budget, limit: 'price', draft: drafts.get('budget'), prefix: '$', placeholder: 'Optional' })}
      ${state.budget === null ? null : html`<p class="budget-result" data-over="${stack.monthly > state.budget}">${describeBudget(stack, state.budget)}</p>`}</div>
  </section>`;
}

function describeOrigin({ kind, payer, sourceUrl, verified }) {
  const payerText = payer === 'employer' ? 'Paid by your employer. ' : '';
  return html`${payerText}${KIND_LABELS[kind]}${verified ? html`, ${sourceLink(sourceUrl, `checked ${formatDate(verified)}`)}` : null}`;
}

function describeBudget({ monthly, isLowerBound }, budget) {
  if (monthly > budget) return `${formatMoney(monthly - budget)} over budget`;
  if (isLowerBound) return 'Cannot be checked while a price is missing';
  return `${formatMoney(budget - monthly)} left`;
}

function overlapSection(state) {
  const overlaps = reviewSubscriptions(state);
  return html`<section class="overlaps" id="overlaps"><h2>Tools that cover the same work</h2>
    ${overlaps.length === 0 ? html`<p class="hint">Every paid plan here covers needed work that the others do not document.</p>` : html`<p class="hint">Overlap can be useful as a backup. Pull the plug to see what you would lose.</p>`}
    <ul>${overlaps.slice(0, SHOWN_OVERLAPS).map(overlapRow)}</ul>
    ${overlaps.length > SHOWN_OVERLAPS ? html`<details id="more-overlaps"><summary>Show ${overlaps.length - SHOWN_OVERLAPS} more</summary><ul>${overlaps.slice(SHOWN_OVERLAPS).map(overlapRow)}</ul></details>` : null}</section>`;
}

function overlapRow(overlap) {
  return html`<li id="overlap-${overlap.productId}">${sourceMark(overlap.productId)}<div><h3>${overlap.name}${overlap.isRarelyUsed ? ', rarely used' : ''}</h3>
      <p>${describeOverlap(overlap)} Without it you would pay ${formatMoney(overlap.saving)} less a month.</p>
      ${actionButton({ id: `try-${overlap.productId}`, action: 'try-cancel', target: overlap.productId, label: 'Try without it', accessibleName: `Try without it: ${overlap.name}`, style: 'link' })}</div></li>`;
}

function describeOverlap({ coveredBy, stageNames }) {
  if (stageNames.length === 0) return 'It covers none of the work you said you need.';
  if (coveredBy.length > NAMED_TOOLS) return `${coveredBy.length} of your other tools also cover ${formatList(stageNames)}.`;
  return `${coveredBy.length === 1 ? `${coveredBy[0]} also covers` : `Between them, ${formatList(coveredBy)} also cover`} ${formatList(stageNames)}.`;
}
