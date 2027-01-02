import { calculateStack } from './cost-engine.js';
import { html } from './dom.js';
import { formatMoney } from './format.js';
import { icon } from './icons.js';
import { agentLab } from './lab-agent.js';
import { scenarioLab } from './lab-scenario.js';
import { subscriptionLab } from './lab-subscription.js';
import { tokenLab } from './lab-token.js';

const LABS = {
  agent: { name: 'Agent Lab', purpose: 'Cost of a session', view: agentLab },
  token: { name: 'Token Lab', purpose: 'Cost of a request', view: tokenLab },
  subscription: { name: 'Subscription Lab', purpose: 'Plan or pay per token', view: subscriptionLab },
  scenario: { name: 'Scenario Lab', purpose: 'Compare alternatives', view: scenarioLab },
};

export function advancedView(state, drafts, view, date) {
  const stack = calculateStack(state);
  const hasStack = stack.lines.length > 0;
  return html`<div class="advanced" id="advanced">
    <div class="sidebar"><nav aria-label="Labs"><ul>${Object.entries(LABS).map(([id, { name, purpose }]) => html`<li><button type="button" id="lab-${id}" data-action="lab" data-target="${id}" data-lab="${id}"${state.activeLab === id ? html` aria-current="true"` : null}><span class="lab-symbol">${icon(id)}</span><span><strong>${name}</strong><span class="lab-purpose">${purpose}</span></span></button></li>`)}</ul></nav>
      <div class="sidebar-stack" id="sidebar-stack"><p>${state.isSample ? 'Sample stack' : 'Your stack'}</p>${hasStack ? html`<p class="stack-total">${stack.isLowerBound ? 'at least ' : ''}${formatMoney(stack.monthly)}<span> a month</span></p>` : html`<p class="hint">No tools added</p>`}
        <button type="button" class="link" id="open-board" data-action="go-simple">${hasStack ? 'Open the patch bay' : 'Add your tools'}</button></div></div>
    <div class="lab" id="lab-panel-${state.activeLab}" data-lab="${state.activeLab}">${LABS[state.activeLab].view(state, drafts, view, date)}</div>
  </div>`;
}
