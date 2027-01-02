import { calculateStack } from './cost-engine.js';
import { html } from './dom.js';
import { formatTotal } from './format.js';
import { icon } from './icons.js';
import { agentLab } from './lab-agent.js';
import { checkupLab } from './lab-checkup.js';
import { optimizerLab } from './lab-optimizer.js';
import { roiLab } from './lab-roi.js';
import { scenarioLab } from './lab-scenario.js';
import { subscriptionLab } from './lab-subscription.js';
import { teamLab } from './lab-team.js';
import { tokenLab } from './lab-token.js';
import { workflowLab } from './lab-workflow.js';

const LABS = {
  agent: { name: 'Agent Lab', purpose: 'Cost of a session', view: agentLab },
  token: { name: 'Token Lab', purpose: 'Cost of a request', view: tokenLab },
  workflow: { name: 'Workflow Lab', purpose: 'Cost of each step', view: workflowLab },
  optimizer: { name: 'Budget Optimizer', purpose: 'Find a better stack', view: optimizerLab },
  subscription: { name: 'Subscription Lab', purpose: 'Plan or pay per token', view: subscriptionLab },
  scenario: { name: 'Scenario Lab', purpose: 'Compare alternatives', view: scenarioLab },
  roi: { name: 'ROI Lab', purpose: 'Time and money back', view: roiLab },
  team: { name: 'Team Lab', purpose: 'Seats and shared credits', view: teamLab },
  checkup: { name: 'Monthly Checkup', purpose: 'Changes and your data', view: checkupLab },
};

export function advancedView(state, drafts, view, date) {
  const stack = calculateStack(state);
  const hasStack = stack.lines.length > 0;
  return html`<div class="advanced" id="advanced">
    <div class="sidebar"><nav aria-label="Labs"><ul>${Object.entries(LABS).map(([id, { name, purpose }]) => html`<li><button type="button" id="lab-${id}" data-action="lab" data-target="${id}" data-lab="${id}"${state.activeLab === id ? html` aria-current="true"` : null}><span class="lab-symbol">${icon(id)}</span><span><strong>${name}</strong><span class="lab-purpose">${purpose}</span></span></button></li>`)}</ul></nav>
      <div class="sidebar-stack" id="sidebar-stack"><p>${state.isSample ? 'Sample stack' : 'Your stack'}</p>${hasStack ? html`<p class="stack-total">${formatTotal(stack.monthly, stack.isLowerBound)}<span> a month</span></p>` : html`<p class="hint">No tools added</p>`}
        <button type="button" class="link" id="open-board" data-action="go-simple">${hasStack ? 'Open the patch bay' : 'Add your tools'}</button></div></div>
    <div class="lab" id="lab-panel-${state.activeLab}" data-lab="${state.activeLab}">${LABS[state.activeLab].view(state, drafts, view, date)}</div>
  </div>`;
}
