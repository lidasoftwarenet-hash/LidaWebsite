import { calculateCreditSaving, calculatePlanPrice, calculateStack, findEligibleApiSpend, findSourceCoverage, listNeededStages } from './cost-engine.js';
import { formatMoney } from './format.js';
import { findPlan, findProduct, isOtherPlan, nameSubscription, STAGES } from './plans.js';

const DEVIN_CHATGPT_SOURCE = 'https://docs.devin.ai/admin/billing/chatgpt';
const PAID_DEVIN_PLANS = new Set(['devin-pro', 'devin-max']);

export function findBenefits(stack) {
  return [
    ...stack.subscriptions.flatMap((subscription) => describeCredit(stack, subscription)),
    ...stack.subscriptions.flatMap(describeCloudCredit),
    ...describeKeyUsage(stack),
    ...describeDevinConnection(stack),
  ];
}

function describeCredit(stack, subscription) {
  const credit = findPlan(subscription.planId).includedApiCredit;
  if (!credit) return [];
  const product = findProduct(subscription.productId);
  const planName = `${product.name} ${findPlan(subscription.planId).name}`;
  const entries = stack.apiSpending.filter(({ provider, amount }) => provider === credit.provider && amount > 0);
  const eligibleSpend = findEligibleApiSpend(stack.apiSpending, credit.provider);
  const saving = calculateCreditSaving(subscription, stack.apiSpending);
  const base = { id: `credit:${product.id}`, kind: 'credit', productId: product.id, sourceUrl: credit.termsUrl, saving: null,
    terms: `Covers ${credit.covers}. Does not cover ${credit.excludes}. You must claim it, your plan must be at least seven days old, and unused credit expires each billing cycle.` };

  if (subscription.creditClaimed && saving > 0) {
    return [{ ...base, status: 'applied', canClaim: true, title: `Your ${planName} credit covers ${formatMoney(saving)} of API spending`,
      detail: `${formatMoney(credit.amount - saving)} of this month's $${credit.amount} credit is left. It does not roll over.` }];
  }
  if (saving > 0) {
    return [{ ...base, status: 'saving', canClaim: true, saving, title: `You could pay ${formatMoney(saving)} less a month`,
      detail: `${planName} includes $${credit.amount} of ${credit.provider} API credits a month. You spend ${formatMoney(eligibleSpend)} on work they can cover.` }];
  }
  if (entries.some(({ channel }) => channel === 'unsure')) {
    return [{ ...base, status: 'check', canClaim: false, title: `Your ${credit.provider} spending might be covered`,
      detail: `${planName} includes $${credit.amount} of API credits a month. Tell us what the spending is for to see if they apply.` }];
  }
  if (entries.length > 0) {
    return [{ ...base, status: 'information', canClaim: false, title: `Your $${credit.amount} API credit does not cover this spending`,
      detail: `${planName} credits work only for direct ${credit.provider} API use, so we have not deducted anything.` }];
  }
  return [{ ...base, status: 'information', canClaim: false, title: `${planName} includes $${credit.amount} of API credits a month`,
    detail: `You have not entered any ${credit.provider} API spending, so there is no saving to show. The credit is there if you build something.` }];
}

function describeCloudCredit(subscription) {
  const { cloudCredit } = findPlan(subscription.planId);
  if (!cloudCredit) return [];
  return [{ id: `cloud:${subscription.productId}`, kind: 'credit', productId: subscription.productId, status: 'information', canClaim: false, saving: null, sourceUrl: cloudCredit.sourceUrl,
    title: `${nameSubscription(subscription)} includes $${cloudCredit.amount} of ${cloudCredit.name} a month`,
    detail: 'We do not count this as a saving, because the page does not say which Gemini API spending it covers.',
    terms: 'It comes with the Google Developer Program benefits of your plan. Check in your Google Cloud billing account what it can pay for.' }];
}

function describeKeyUsage({ subscriptions, apiSpending }) {
  return subscriptions.flatMap(({ productId, planId }) => {
    const product = findProduct(productId);
    const entry = apiSpending.find(({ provider, channel, amount }) => provider === product.apiProvider && channel === 'interactive' && amount > 0);
    if (!entry || !findPlan(planId).documentedStages.includes('agent')) return [];
    return [{ id: `key:${productId}`, kind: 'duplicate', productId, status: 'check', canClaim: false, saving: null, sourceUrl: product.sourceUrl,
      title: `You may be paying twice for ${product.includes}`,
      detail: `Your plan already includes ${product.includes}, and you also spend ${formatMoney(entry.amount)} a month on it through an API key.`,
      terms: 'This can be deliberate, for example after you reach a limit. An API key in your environment can also override your plan without you noticing.' }];
  });
}

function describeDevinConnection({ subscriptions }) {
  const chatGpt = subscriptions.find(({ productId }) => productId === 'chatgpt');
  const devin = subscriptions.find(({ planId }) => PAID_DEVIN_PLANS.has(planId));
  if (!chatGpt || !devin || isOtherPlan(chatGpt.planId)) return [];
  return [{ id: 'connection:devin', kind: 'bundle', productId: 'devin', status: 'information', canClaim: false, saving: null, sourceUrl: DEVIN_CHATGPT_SOURCE,
    title: 'Your ChatGPT plan can pay for GPT work in Devin', detail: 'Connect it in Devin, and GPT requests use your ChatGPT allowance instead of your Devin quota.',
    terms: 'Covers GPT models in sessions you own. Other models, fast variants and cloud machine time still use Devin quota.' }];
}

export function reviewSubscriptions(stack) {
  const neededStages = listNeededStages(stack);
  return stack.subscriptions.flatMap((subscription) => {
    const coveredStages = STAGES.filter(({ id }) => findSourceCoverage(stack, subscription.productId, id) === 'documented');
    const { amount } = calculatePlanPrice(subscription);
    if (subscription.payer !== 'me' || !amount || coveredStages.length === 0) return [];
    const others = stack.subscriptions.filter(({ productId }) => productId !== subscription.productId);
    const coveringProducts = new Set();
    const usedStages = coveredStages.filter((stage) => neededStages.includes(stage));
    const isFullyCovered = usedStages.every(({ id: stageId }) => {
      const covering = others.filter(({ productId }) => findSourceCoverage(stack, productId, stageId) === 'documented');
      covering.forEach(({ productId }) => coveringProducts.add(findProduct(productId).name));
      return covering.length > 0;
    });
    if (!isFullyCovered) return [];
    const saving = calculateStack(stack).monthly - calculateStack({ ...stack, subscriptions: others }).monthly;
    return [{
      productId: subscription.productId, name: nameSubscription(subscription), saving,
      isRarelyUsed: subscription.frequency === 'rarely', coveredBy: [...coveringProducts],
      stageNames: usedStages.map(({ name }) => name.toLowerCase()),
    }];
  }).sort((first, second) => Number(second.isRarelyUsed) - Number(first.isRarelyUsed) || second.saving - first.saving);
}
