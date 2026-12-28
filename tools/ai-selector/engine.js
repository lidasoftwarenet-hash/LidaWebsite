// Pure functions. Counts and limits are per request, prices per million tokens.
export const active = model => ['GA', 'Preview'].includes(model.status);
export const profiles = {
    general: ['reasoning', 'tools', 'structured'],
    coding: ['coding', 'reasoning', 'tools', 'agents'],
    agents: ['agents', 'tools', 'structured', 'reasoning'],
    reasoning: ['reasoning'],
    chatbot: ['tools', 'structured'],
    rag: ['rag', 'tools', 'structured', 'reasoning'],
    vision: ['image', 'video', 'audio', 'pdf']
};

export function quote(model, job) {
    const { input, output, runs, cache, offPeak, date } = job;
    if (![input, output, runs].every(Number.isSafeInteger) || input < 0 || output < 0 ||
        runs < 1 || !Number.isFinite(cache) || cache < 0 || cache > 100) {
        throw new RangeError('Invalid workload');
    }
    const size = input + (model.tierIncludesOutput ? output : 0);
    let rates = model.future && date >= model.future.from ? model.future : model;
    if (model.tier && size > model.tier.above) rates = model.tier;
    const factor = offPeak ? model.offPeakFactor ?? 1 : 1;
    const rate = key => rates[key] == null ? null : rates[key] * factor;
    const prices = { input: rate('input'), output: rate('output'), cached: rate('cached') };
    const hits = Math.round(input * cache / 100);
    const tokens = { input: input - hits, cached: hits, output };
    let total = 0;
    for (const [key, count] of Object.entries(tokens)) {
        if (count && prices[key] == null) return { prices, cost: null };
        total += count * prices[key];
    }
    return { prices, cost: (input || output) ? total * runs / 1e6 : null };
}

function limitIssue(model, { input, output }) {
    if (!input) return 'Enter an input';
    if (model.maxInput != null && input > model.maxInput) return 'Input exceeds limit';
    if (model.context != null && input + output > model.context) return 'Exceeds context';
    if (model.maxOutput != null && output > model.maxOutput) return 'Exceeds standard output';
    return '';
}

export function evaluate(model, job) {
    if (!active(model)) return { ...model, score: null, cost: null, reason: model.status };
    const { input, output, runs, profile, weights } = job;
    const { prices, cost } = quote(model, job);
    const wanted = profiles[profile];
    if (!wanted || ![weights.fit, weights.speed, weights.cost].every(w => Number.isFinite(w) && w >= 0)) {
        throw new RangeError('Invalid recommendation preferences');
    }
    const matched = wanted.filter(tag => model.features.includes(tag));
    const essential = { coding: ['coding'], agents: ['agents','tools'], reasoning: ['reasoning'] }[profile] ?? [];
    const missing = essential.some(key => !matched.includes(key)) || !matched.length;
    const total = weights.fit + weights.speed + weights.cost;
    const limit = limitIssue(model, job);
    let reason = limit;
    if (!limit) {
        if (model.context == null || model.maxOutput == null) reason = 'Unverified limits';
        else if (weights.cost && cost == null) reason = 'Missing rate';
        else if (!total) reason = 'No priorities';
        else if (missing && weights.fit) reason = 'No documented task match';
        else if (!weights.fit && !weights.cost && !model.features.includes('fast')) reason = 'No speed evidence';
    }

    // Fixed reference of $1/M blended tokens. Adding a costly outlier or
    // changing the provider filter cannot change another model's score.
    const blended = cost == null ? null : cost * 1e6 / ((input + output) * runs);
    const economy = blended == null ? 0 : 1 / (1 + blended);
    const speed = model.features.includes('fast') ? 1 : 0;
    const coverage = matched.length / wanted.length;
    const score = reason ? null : 100 *
        (weights.fit * coverage + weights.speed * speed + weights.cost * economy) / total;
    return { ...model, prices, cost: limit ? null : cost, matched, score, reason };
}

export function select(models, job, filters = {}) {
    const { archive = false, provider, status, required = [], sort = 'score', grouped } = filters;
    return models.filter(m => active(m) !== archive &&
        (!provider || m.provider === provider) && (!status || m.status === status) &&
        (archive || required.every(tag => m.features.includes(tag))))
        .map(m => evaluate(m, job))
        .sort((a, b) => {
            const group = grouped && a.provider.localeCompare(b.provider);
            if (group) return group;
            if (sort === 'cost' && a.cost !== b.cost) return (a.cost ?? Infinity) - (b.cost ?? Infinity);
            if (sort === 'context' && a.context !== b.context) return (b.context ?? 0) - (a.context ?? 0);
            if (sort === 'score' && a.score !== b.score) return (b.score ?? -1) - (a.score ?? -1);
            return a.name.localeCompare(b.name, 'en', { numeric: true });
        });
}
