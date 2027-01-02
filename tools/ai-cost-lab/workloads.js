export const SLIDER_STEPS = 200;

const SLIDERS = {
  calls: { minimum: 1, maximum: 300, isLogarithmic: true },
  startTokens: { minimum: 1_000, maximum: 200_000, isLogarithmic: true },
  growthTokens: { minimum: 100, maximum: 20_000, isLogarithmic: true },
  outputTokens: { minimum: 50, maximum: 20_000, isLogarithmic: true },
  inputTokens: { minimum: 100, maximum: 500_000, isLogarithmic: true },
  requests: { minimum: 1, maximum: 100_000, isLogarithmic: true },
  sessionsPerMonth: { minimum: 1, maximum: 1_000, isLogarithmic: true },
  growthPercent: { minimum: 0, maximum: 50 },
  developers: { minimum: 1, maximum: 200, isLogarithmic: true },
  apiMultiplier: { minimum: 0, maximum: 5, decimals: 1 },
  priceChangePercent: { minimum: -50, maximum: 100 },
};

const PRECISE_DIGITS = 2;

function roundForReading(value, { decimals = 0, isLogarithmic }) {
  if (!isLogarithmic) return Number(value.toFixed(decimals));
  return Number(value.toPrecision(value < 100 ? PRECISE_DIGITS + 1 : PRECISE_DIGITS)) < 1 ? 1 : Math.round(Number(value.toPrecision(PRECISE_DIGITS)));
}

export function findSliderValue(name, position) {
  const slider = SLIDERS[name];
  const share = position / SLIDER_STEPS;
  if (position >= SLIDER_STEPS) return slider.maximum;
  if (!slider.isLogarithmic) return roundForReading(slider.minimum + (slider.maximum - slider.minimum) * share, slider);
  return roundForReading(slider.minimum * (slider.maximum / slider.minimum) ** share, slider);
}

export function createSlider(name, value, text) {
  const { minimum, maximum, isLogarithmic } = SLIDERS[name];
  const limited = Math.min(maximum, Math.max(minimum, value));
  const share = isLogarithmic ? Math.log(limited / minimum) / Math.log(maximum / minimum) : (limited - minimum) / (maximum - minimum);
  return { name, steps: SLIDER_STEPS, position: Math.round(share * SLIDER_STEPS), text };
}

export const SESSION_PRESETS = {
  fix: { label: 'Small fix', values: { calls: 12, startTokens: 15_000, growthTokens: 1_500, outputTokens: 400 } },
  feature: { label: 'Feature', values: { calls: 50, startTokens: 20_000, growthTokens: 2_000, outputTokens: 500 } },
  refactor: { label: 'Long refactor', values: { calls: 150, startTokens: 40_000, growthTokens: 2_500, outputTokens: 700 } },
};

export const TOKEN_PRESETS = {
  question: { label: 'Chat question', values: { inputTokens: 1_500, cachedTokens: 0, outputTokens: 600 } },
  review: { label: 'Code review', values: { inputTokens: 20_000, cachedTokens: 0, outputTokens: 1_000 } },
  documents: { label: 'Long documents', values: { inputTokens: 150_000, cachedTokens: 100_000, outputTokens: 2_000 } },
};

export function findActivePreset(presets, current) {
  const match = Object.entries(presets).find(([, { values }]) => Object.entries(values).every(([field, value]) => current[field] === value));
  return match?.[0] ?? null;
}
