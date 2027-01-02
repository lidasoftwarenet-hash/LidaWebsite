const ANTHROPIC_PRICING = 'https://platform.claude.com/docs/en/about-claude/pricing';
const OPENAI_PRICING = 'https://developers.openai.com/api/docs/pricing';
const GEMINI_PRICING = 'https://aistudio.google.com/docs/pricing';
const OPENAI_VERIFIED_MODELS = new Set(['gpt-6.3-astra', 'gpt-6.2-sol', 'gpt-6.1-terra', 'gpt-6-luna']);
const GEMINI_4_MODELS = new Set(['gemini-4-carbon', 'gemini-4-neon', 'gemini-helium']);
const SHORT_CACHE_WRITE = 1.25;
const NO_SURCHARGE = 1;

export const GEMINI_CACHE_CHANGE_DATE = '2027-01-12';

export function findCacheWriteRule(model, date) {
  if (model.provider === 'Anthropic') return { multiplier: SHORT_CACHE_WRITE, lifetime: '5 minutes', sourceUrl: ANTHROPIC_PRICING };
  if (OPENAI_VERIFIED_MODELS.has(model.id)) return { multiplier: SHORT_CACHE_WRITE, lifetime: '30 minutes', sourceUrl: OPENAI_PRICING };
  if (GEMINI_4_MODELS.has(model.id)) {
    const multiplier = date >= GEMINI_CACHE_CHANGE_DATE ? SHORT_CACHE_WRITE : NO_SURCHARGE;
    return { multiplier, lifetime: '5 minutes or more', sourceUrl: GEMINI_PRICING };
  }
  return null;
}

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
