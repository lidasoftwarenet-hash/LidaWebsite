const GEMINI_4_MODELS = new Set(['gemini-4-carbon', 'gemini-4-neon', 'gemini-helium']);
const MODELS_WITHOUT_CACHED_PRICE = new Set(['mistral-small-2603']);
const SHORT_CACHE_WRITE = 1.25;
const SAME_AS_INPUT = 1;
const GPT_5_6_CACHE_READ = 0.1;

const SOURCES = {
  anthropic: 'https://platform.claude.com/docs/en/about-claude/pricing',
  openai: 'https://developers.openai.com/api/docs/guides/prompt-caching',
  gemini: 'https://ai.google.dev/gemini-api/docs/caching',
  deepseek: 'https://api-docs.deepseek.com/guides/kv_cache/',
  xai: 'https://docs.x.ai/developers/advanced-api-usage/prompt-caching/usage-and-pricing',
  mistral: 'https://docs.mistral.ai/inference/conversations/advanced/prompt-caching',
  mistralPricing: 'https://docs.mistral.ai/inference/pricing',
  groq: 'https://console.groq.com/docs/prompt-caching',
  minimax: 'https://platform.minimax.io/docs/api-reference/text-prompt-caching',
  kimi: 'https://platform.kimi.ai/docs/pricing/chat',
  qwen: 'https://www.alibabacloud.com/help/en/model-studio/context-cache',
  cohere: 'https://docs.cohere.com/docs/how-does-cohere-pricing-work',
};

export const GEMINI_CACHE_CHANGE_DATE = '2027-01-12';
export const CACHE_RULES_VERIFIED = '2027-01-02';

const createDocumentedPolicy = (sourceUrl, writeMultiplier, lifetime, readMultiplier = null) => ({
  status: 'documented', sourceUrl, writeMultiplier, readMultiplier, lifetime, note: null,
});
const createUnpricedPolicy = (status, sourceUrl, note) => ({
  status, sourceUrl, writeMultiplier: null, readMultiplier: null, lifetime: null, note,
});

const HOST_POLICIES = {
  Groq: () => createDocumentedPolicy(SOURCES.groq, SAME_AS_INPUT, '2 hours without use'),
  Mistral: () => createDocumentedPolicy(SOURCES.mistral, SAME_AS_INPUT, null),
  'Alibaba Cloud International': () => createUnpricedPolicy('unverified', SOURCES.qwen,
    'Alibaba Cloud supports caching for this model, but we could not confirm its exact cache prices. As an example, it names 10% of the input price for cached input and 125% for cache writes.'),
  'Self-hosted': () => createUnpricedPolicy('unverified', null, 'Cache prices depend on where you run this model.'),
};

const PROVIDER_POLICIES = {
  Anthropic: () => createDocumentedPolicy(SOURCES.anthropic, SHORT_CACHE_WRITE, '5 minutes'),
  OpenAI: ({ id }) => createDocumentedPolicy(SOURCES.openai, SHORT_CACHE_WRITE, '30 minutes', id.startsWith('gpt-5.6-') ? GPT_5_6_CACHE_READ : null),
  Google: findGeminiPolicy,
  DeepSeek: () => createDocumentedPolicy(SOURCES.deepseek, SAME_AS_INPUT, 'a few hours to a few days'),
  xAI: () => createDocumentedPolicy(SOURCES.xai, SAME_AS_INPUT, null),
  Mistral: ({ id }) => (MODELS_WITHOUT_CACHED_PRICE.has(id)
    ? createUnpricedPolicy('unsupported', SOURCES.mistralPricing, 'Mistral lists no cached price for this model.')
    : createDocumentedPolicy(SOURCES.mistral, SAME_AS_INPUT, null)),
  MiniMax: () => createDocumentedPolicy(SOURCES.minimax, SAME_AS_INPUT, null),
  'Moonshot AI': () => createDocumentedPolicy(SOURCES.kimi, SAME_AS_INPUT, '5 minutes'),
  Cohere: () => createUnpricedPolicy('unsupported', SOURCES.cohere, 'Cohere publishes no caching discount for this model.'),
};

const UNKNOWN_POLICY = createUnpricedPolicy('unverified', null, 'We have not checked the cache prices of this provider.');

function findGeminiPolicy({ id }, date) {
  const isPaidWrite = GEMINI_4_MODELS.has(id) && date >= GEMINI_CACHE_CHANGE_DATE;
  return isPaidWrite
    ? createDocumentedPolicy(SOURCES.gemini, SHORT_CACHE_WRITE, '5 minutes or more')
    : createDocumentedPolicy(SOURCES.gemini, SAME_AS_INPUT, 'up to 24 hours, without a guarantee');
}

export function findCachePolicy(model, date) {
  const createPolicy = HOST_POLICIES[model.host] ?? PROVIDER_POLICIES[model.provider];
  return createPolicy ? createPolicy(model, date) : UNKNOWN_POLICY;
}

export const isCachingSupported = (model, date) => findCachePolicy(model, date).status !== 'unsupported';

export function findAnnouncedChanges(model, date) {
  const changes = [];
  if (model.future && model.future.from > date) {
    changes.push({ from: model.future.from, description: `Input $${model.future.input} and output $${model.future.output} per million tokens` });
  }
  if (GEMINI_4_MODELS.has(model.id) && date < GEMINI_CACHE_CHANGE_DATE) {
    changes.push({ from: GEMINI_CACHE_CHANGE_DATE, description: 'Cache writes rise to 1.25 times the input price' });
  }
  return changes;
}
