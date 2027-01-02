export const CATALOG_VERIFIED = '2027-01-02';
export const OTHER_PLAN_SUFFIX = '-other';
export const CUSTOM_NAME_LENGTH = 24;
const CUSTOM_PREFIX = 'custom-';
const CUSTOM_NAME_PATTERN = new RegExp(`^[\\p{L}\\p{N}][\\p{L}\\p{N}.+_-]{0,${CUSTOM_NAME_LENGTH - 1}}$`, 'u');
const MONOGRAM_LENGTH = 2;
const GOOGLE_CREDIT_SOURCE = 'https://gemini.google/us/subscriptions/?hl=en';
const AGING_DAYS = 45;
const STALE_DAYS = 90;
const MILLISECONDS_PER_DAY = 86_400_000;

export const STAGES = [
  { id: 'completion', name: 'Code completion', explanation: 'Suggestions while you type' },
  { id: 'chat', name: 'Planning chat', explanation: 'Questions, design and plans' },
  { id: 'agent', name: 'Agent coding', explanation: 'Multi-step changes in your code' },
  { id: 'review', name: 'Pull request review', explanation: 'Automatic review on GitHub' },
  { id: 'automation', name: 'Automation', explanation: 'Scripts and CI without you at the keyboard' },
];

const CLAUDE_CREDIT_TERMS = 'https://support.claude.com/en/articles/17154008-monthly-api-credits-for-max-ultra-and-team-plans';
const OPENAI_CREDIT_TERMS = 'https://developers.openai.com/api/docs/guides/chatgpt-api-credits';

const unpublished = (statement) => ({ kind: 'unpublished', statement });
const publishedMoney = (statement, guaranteedAmount, variableAmount = 0) => ({ kind: 'money', statement, guaranteedAmount, variableAmount });
const publishedCredits = (creditCount) => ({ kind: 'credits', statement: `${creditCount.toLocaleString('en-US')} credits a month`, creditCount });

const anthropicCredit = (amount) => ({ amount, provider: 'Anthropic', termsUrl: CLAUDE_CREDIT_TERMS,
  covers: 'Claude API, Agent SDK and Managed Agents', excludes: 'interactive Claude Code, extra plan usage, Bedrock, Vertex AI and Foundry' });
const googleCloudCredit = (amount) => ({ amount, name: 'Google Cloud credits', sourceUrl: GOOGLE_CREDIT_SOURCE });
const openAiCredit = (amount) => ({ amount, provider: 'OpenAI', termsUrl: OPENAI_CREDIT_TERMS,
  covers: 'paid OpenAI API usage', excludes: 'Codex, including Codex with an API key' });

function createPlan(id, name, monthlyPrice, documentedStages, details = {}) {
  return {
    id, name, monthlyPrice, documentedStages,
    annualPrice: null, unaffectedByLimit: [], excludedStages: [], allowance: unpublished('No fixed amount published'),
    includedApiCredit: null, cloudCredit: null, ...details,
  };
}

function createProduct(id, name, details, plans) {
  const otherPlan = createPlan(`${id}${OTHER_PLAN_SUFFIX}`, 'Other or older plan', null, [], { allowance: unpublished('Check your account') });
  return { id, name, formerNames: [], extraUsageLabel: null, apiProvider: null, apiKeyStages: [], ...details, plans: [...plans, otherPlan] };
}

const CLAUDE_STAGES = ['chat', 'agent', 'automation'];
const CHATGPT_STAGES = ['chat', 'agent', 'review', 'automation'];
const COPILOT_STAGES = ['completion', 'chat', 'agent', 'review'];
const ANTIGRAVITY_STAGES = ['completion', 'chat', 'agent', 'automation'];
const GROK_FULL_STAGES = ['chat', 'agent', 'review'];
const KIRO_STAGES = ['chat', 'agent', 'automation'];

export const PRODUCTS = [
  createProduct('claude', 'Claude', {
    monogram: 'C', includes: 'Claude Code', sourceUrl: 'https://claude.com/pricing', extraUsageLabel: 'usage credits at API rates',
    apiProvider: 'Anthropic', apiKeyStages: ['agent', 'automation'],
  }, [
    createPlan('claude-free', 'Free', 0, ['chat'], { excludedStages: ['agent'] }),
    createPlan('claude-pro', 'Pro', 20, CLAUDE_STAGES, { annualPrice: 200, excludedStages: ['review'], allowance: unpublished('More usage than Free') }),
    createPlan('claude-max', 'Max', 100, CLAUDE_STAGES, { excludedStages: ['review'], allowance: unpublished('5x Pro usage'), includedApiCredit: anthropicCredit(100) }),
    createPlan('claude-ultra', 'Ultra', 200, CLAUDE_STAGES, { excludedStages: ['review'], allowance: unpublished('10x Pro usage every week, no 5-hour limit for verified accounts'), includedApiCredit: anthropicCredit(200) }),
  ]),
  createProduct('chatgpt', 'ChatGPT', {
    monogram: 'GPT', includes: 'Codex', sourceUrl: 'https://learn.chatgpt.com/docs/pricing', extraUsageLabel: 'ChatGPT credits',
    apiProvider: 'OpenAI', apiKeyStages: ['agent', 'automation'],
  }, [
    createPlan('chatgpt-go', 'Go', 8, ['chat', 'agent'], { allowance: unpublished('Lightweight coding tasks') }),
    createPlan('chatgpt-plus', 'Plus', 20, CHATGPT_STAGES, { excludedStages: ['completion'], allowance: unpublished('Estimated ranges, not fixed message limits') }),
    createPlan('chatgpt-pro-100', 'Pro 100', 100, CHATGPT_STAGES, { allowance: unpublished('Currently no five-hour limit'), includedApiCredit: openAiCredit(100) }),
    createPlan('chatgpt-pro-200', 'Pro 200', 200, CHATGPT_STAGES, { allowance: unpublished('Currently no five-hour limit'), includedApiCredit: openAiCredit(200) }),
    createPlan('chatgpt-pro-500', 'Pro 500', 500, CHATGPT_STAGES, { allowance: unpublished('Currently no five-hour limit'), includedApiCredit: openAiCredit(500) }),
  ]),
  createProduct('copilot', 'GitHub Copilot', {
    includes: 'Copilot CLI', sourceUrl: 'https://docs.github.com/en/copilot/concepts/billing-and-usage/individuals/billing',
    extraUsageLabel: 'extra AI credits',
  }, [
    createPlan('copilot-free', 'Free', 0, ['completion', 'chat', 'agent'], { excludedStages: ['review'], allowance: unpublished('2,000 completions a month and an unspecified credit allowance') }),
    createPlan('copilot-pro', 'Pro', 10, COPILOT_STAGES, { unaffectedByLimit: ['completion'], allowance: publishedMoney('$15 of AI credits, $5 of it variable', 10, 5) }),
    createPlan('copilot-pro-plus', 'Pro+', 39, COPILOT_STAGES, { unaffectedByLimit: ['completion'], allowance: publishedMoney('$70 of AI credits, $31 of it variable', 39, 31) }),
    createPlan('copilot-max', 'Max', 100, COPILOT_STAGES, { unaffectedByLimit: ['completion'], allowance: publishedMoney('$200 of AI credits, $100 of it variable', 100, 100) }),
  ]),
  createProduct('grok', 'Grok Build', {
    monogram: 'Gr', formerNames: ['Cursor'], includes: 'Grok', sourceUrl: 'https://docs.grok.com/x-subscription/pricing', extraUsageLabel: 'prepaid top-ups',
  }, [
    createPlan('grok-free', 'Free', 0, ['chat', 'agent']),
    createPlan('grok-plus', 'Plus', 8, ['chat', 'agent'], { annualPrice: 80, excludedStages: ['review'], allowance: unpublished('Shared weekly pool') }),
    createPlan('grok-premium', 'Premium', 30, GROK_FULL_STAGES, { annualPrice: 300, allowance: unpublished('4x Plus usage') }),
    createPlan('grok-super', 'Super', 100, GROK_FULL_STAGES, { annualPrice: 1000, allowance: unpublished('15x Plus usage') }),
    createPlan('grok-ultra', 'Ultra', 200, GROK_FULL_STAGES, { annualPrice: 2000, allowance: unpublished('50x Plus usage') }),
  ]),
  createProduct('google', 'Google AI', {
    includes: 'Antigravity', sourceUrl: 'https://gemini.google/us/subscriptions/?hl=en', extraUsageLabel: 'Google AI credits',
  }, [
    createPlan('google-free', 'Free', 0, ANTIGRAVITY_STAGES, { unaffectedByLimit: ['completion'], allowance: unpublished('Baseline quota, refreshed weekly') }),
    createPlan('google-plus', 'Plus', 4.99, ANTIGRAVITY_STAGES, { unaffectedByLimit: ['completion'], allowance: unpublished('Weekly rate limit') }),
    createPlan('google-pro', 'Pro', 19.99, ANTIGRAVITY_STAGES, { unaffectedByLimit: ['completion'], allowance: unpublished('Refreshed every 5 hours, up to a weekly limit'), cloudCredit: googleCloudCredit(10) }),
    createPlan('google-ultra', 'Ultra', 99.99, ANTIGRAVITY_STAGES, { unaffectedByLimit: ['completion'], allowance: unpublished('Higher 5-hour and weekly limits'), cloudCredit: googleCloudCredit(40) }),
    createPlan('google-ultra-20x', 'Ultra 20x', 199.99, ANTIGRAVITY_STAGES, { unaffectedByLimit: ['completion'], allowance: unpublished('20x higher usage limits than Pro'), cloudCredit: googleCloudCredit(100) }),
  ]),
  createProduct('devin', 'Devin', {
    monogram: 'De', formerNames: ['Windsurf'], includes: 'Devin Desktop', sourceUrl: 'https://devin.ai/pricing', extraUsageLabel: 'on-demand credits at API pricing',
  }, [
    createPlan('devin-free', 'Free', 0, ['completion', 'agent'], { unaffectedByLimit: ['completion'], allowance: unpublished('Light quota') }),
    createPlan('devin-pro', 'Pro', 20, ['completion', 'agent'], { unaffectedByLimit: ['completion'], allowance: unpublished('Increased quotas') }),
    createPlan('devin-max', 'Max', 200, ['completion', 'agent'], { unaffectedByLimit: ['completion'], allowance: unpublished('Significantly higher quotas') }),
  ]),
  createProduct('kiro', 'Kiro', {
    monogram: 'Ki', includes: 'Kiro CLI', sourceUrl: 'https://kiro.dev/pricing/', extraUsageLabel: 'add-on credits at $0.04 each',
  }, [
    createPlan('kiro-free', 'Free', 0, ['chat', 'agent'], { allowance: publishedCredits(50) }),
    createPlan('kiro-pro', 'Pro', 20, KIRO_STAGES, { allowance: publishedCredits(1000) }),
    createPlan('kiro-pro-plus', 'Pro+', 40, KIRO_STAGES, { allowance: publishedCredits(2000) }),
    createPlan('kiro-pro-max', 'Pro Max', 100, KIRO_STAGES, { allowance: publishedCredits(5000) }),
    createPlan('kiro-power', 'Power', 200, KIRO_STAGES, { allowance: publishedCredits(10000) }),
  ]),
  createProduct('zed', 'Zed', {
    includes: 'the Zed editor', sourceUrl: 'https://zed.dev/pricing', extraUsageLabel: 'tokens at API list price plus 10%',
  }, [
    createPlan('zed-pro', 'Pro', 10, ['completion', 'chat'], { unaffectedByLimit: ['completion'], allowance: unpublished('$5 of tokens included') }),
  ]),
  createProduct('replit', 'Replit', { monogram: 'Re', includes: 'the Replit workspace', sourceUrl: 'https://replit.com/pricing' }, [
    createPlan('replit-core', 'Core', 20, ['chat'], { annualPrice: 216, allowance: unpublished('$20 towards more powerful models') }),
    createPlan('replit-pro', 'Pro', 100, ['chat'], { annualPrice: 1080, allowance: unpublished('$100 of credits') }),
  ]),
];

export const API_PROVIDERS = [
  { name: 'Anthropic', productId: 'claude' },
  { name: 'OpenAI', productId: 'chatgpt' },
  { name: 'Google', productId: 'google' },
  { name: 'Other API', productId: 'other' },
];

export const API_CHANNELS = {
  direct: { label: 'My own apps or scripts', stages: ['automation'] },
  interactive: { label: 'Claude Code or Codex', stages: ['agent'] },
  cloud: { label: 'Bedrock, Vertex or Foundry', stages: ['automation'] },
  unsure: { label: 'Not sure', stages: [] },
};

export const isCustomProduct = (productId) => typeof productId === 'string' && productId.startsWith(CUSTOM_PREFIX);

export function createCustomProductId(name) {
  const identifier = name.trim().replaceAll(/\s+/g, '_');
  return CUSTOM_NAME_PATTERN.test(identifier) ? `${CUSTOM_PREFIX}${identifier}` : null;
}

function createCustomProduct(productId) {
  const identifier = productId.slice(CUSTOM_PREFIX.length);
  if (!CUSTOM_NAME_PATTERN.test(identifier)) return null;
  return {
    id: productId, name: identifier.replaceAll('_', ' '), monogram: identifier.slice(0, MONOGRAM_LENGTH), formerNames: [], includes: null, sourceUrl: null,
    extraUsageLabel: null, apiProvider: null, apiKeyStages: [],
    plans: [createPlan(`${productId}${OTHER_PLAN_SUFFIX}`, 'Your tool', null, [], { allowance: unpublished('You added this tool, so we know only what you entered') })],
  };
}

export function findProduct(productId) {
  if (isCustomProduct(productId)) return createCustomProduct(productId);
  return PRODUCTS.find(({ id }) => id === productId) ?? null;
}

export function findPlan(planId) {
  if (isCustomProduct(planId)) return createCustomProduct(planId.slice(0, -OTHER_PLAN_SUFFIX.length))?.plans.find(({ id }) => id === planId) ?? null;
  return PRODUCTS.flatMap(({ plans }) => plans).find(({ id }) => id === planId) ?? null;
}

export function findProductByName(name) {
  const wanted = name.trim().toLowerCase();
  return PRODUCTS.find((product) => [product.name, product.includes, ...product.formerNames].some((known) => known.toLowerCase() === wanted)) ?? null;
}

export const nameSubscription = ({ productId, planId }) => (isCustomProduct(productId) ? findProduct(productId).name : `${findProduct(productId).name} ${findPlan(planId).name}`);

export function findPriceAge(verifiedDate, date) {
  const days = Math.floor((Date.parse(date) - Date.parse(verifiedDate)) / MILLISECONDS_PER_DAY);
  if (days > STALE_DAYS) return 'stale';
  return days > AGING_DAYS ? 'aging' : 'fresh';
}
export const findEntryPlan = ({ plans }) => plans.find(({ monthlyPrice }) => monthlyPrice > 0);
export const isOtherPlan = (planId) => planId.endsWith(OTHER_PLAN_SUFFIX);

export function findPlanCoverage(plan, stageId) {
  if (plan.documentedStages.includes(stageId)) return 'documented';
  return plan.excludedStages.includes(stageId) ? 'excluded' : 'unconfirmed';
}

export function findNextPlan(planId) {
  const product = PRODUCTS.find(({ plans }) => plans.some(({ id }) => id === planId));
  const current = findPlan(planId);
  if (!product || current.monthlyPrice === null) return null;
  return product.plans.find(({ monthlyPrice }) => monthlyPrice !== null && monthlyPrice > current.monthlyPrice) ?? null;
}
