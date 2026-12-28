import test from 'node:test';
import assert from 'node:assert/strict';
import { models, verified } from './data.js';
import { active, evaluate, quote, select } from './engine.js';
import { snippet } from './snippets.js';

const model = id => models.find(m => m.id === id);
const base = {
    input: 1000, output: 100, runs: 1, cache: 0, offPeak: false, date: verified,
    profile: 'general', weights: { fit: 50, speed: 50, cost: 50 }
};
const results = (filters = {}, job = {}) => select(models, { ...base, ...job },
    { archive: false, required: [], sort: 'score', ...filters });
const price = (id, input, more) => quote(model(id), { ...base, input, ...more }).prices;
const near = (a,b) => assert.ok(Math.abs(a-b) < 1e-10, a+' vs '+b);

test('catalog has unique identifiers, dated evidence and valid rates', () => {
    assert.equal(new Set(models.map(m => m.id)).size, models.length);
    for (const m of models) {
        assert.match(m.id, /^[a-zA-Z0-9./-]+$/);
        assert.ok(['GA','Preview','Deprecated','Retired'].includes(m.status));
        assert.ok(m.sources.length && m.sources.every(s => new URL(s).protocol === 'https:'));
        assert.match(m.verified, /^\d{4}-\d\d-\d\d$/);
        for (const rates of [m, m.tier, m.future].filter(Boolean)) {
            for (const key of ['input','cached','output']) {
                assert.ok(rates[key] === null || (Number.isFinite(rates[key]) && rates[key] >= 0));
            }
        }
        if (!active(m)) continue;
        assert.ok(m.context > 0 && (m.maxOutput === null || m.maxOutput > 0));
        assert.ok(m.apiId || m.host === 'Self-hosted');
        assert.equal(new Set(m.features).size, m.features.length);
    }
});

test('cache replaces part of input, runs multiply total only', () => {
    const m = model('gpt-6.3-astra');
    near(quote(m, { ...base, runs: 3, cache: 25 }).cost, (750*8+250*.4+100*40)*3/1e6);
    near(quote(m, { ...base, cache: 100 }).cost, .0044);
    assert.equal(quote(model('qwen4-max'),{ ...base,cache: 10 }).cost,null);
    assert.equal(quote(model('llama-4-scout'), base).cost,null);
});

test('tier boundaries apply to the entire request', () => {
    for (const [id,n,low,high] of [
        ['gpt-6.2-sol',272000,2,4], ['claude-haiku-5-5',100000,.1,.5],
        ['gemini-3.1-pro-preview',200000,2,4], ['qwen3.7-plus',256000,.4,1.2],
        ['grok-4.7',199899,2,4]
    ]) {
        assert.equal(price(id,n).input,low);
        assert.equal(price(id,n+1).input,high);
    }
    assert.deepEqual(price('gpt-6.3-astra',272001),{input:16,output:60,cached:.8});
    assert.equal(price('gpt-5.6-sol',272001).cached,null);
});

test('seasonal and off-peak pricing use explicit scenario', () => {
    assert.equal(price('gemini-3.8-flash',500,{date:'2026-12-31'}).output,3.75);
    assert.equal(price('gemini-3.8-flash',500,{date:'2027-01-01'}).output,7.5);
    assert.deepEqual(price('deepseek-flash',500,{offPeak:true}),{input:.15,output:.6,cached:.003});
    assert.equal(price('deepseek-v4-pro',500).output,3.96);
});

test('reject invalid inputs and avoid empty recommendations', () => {
    for (const bad of [{runs:0},{input:-1},{cache:101},{output:1.1},{cache:NaN}])
        assert.throws(() => quote(models[0],{...base,...bad}), RangeError);
    assert.ok(results({}, {input:0}).every(m => m.score === null && m.cost === null));
    assert.ok(results({}, {weights:{fit:0,speed:0,cost:0}}).every(m => m.score === null));
});

test('output reservation, input cap and combined context are enforced per run', () => {
    const oss = model('openai/gpt-oss-120b');
    assert.ok(evaluate(oss,{...base,input:65536,output:65536,runs:9}).score > 0);
    assert.equal(evaluate(oss,{...base,input:65537,output:65536}).cost,null);
    assert.equal(evaluate(oss,{...base,output:65537}).score,null);
    assert.equal(evaluate(model('gpt-6.3-astra'),{...base,input:922001}).score,null);
});

test('unknowns, task requirements and lifecycle are respected', () => {
    assert.equal(evaluate(model('grok-4.7'),base).score,null);
    assert.equal(evaluate(model('command-a-plus-05-2026'),base).score,null);
    assert.equal(evaluate(model('gpt-6-luna'),{...base,profile:'coding'}).score,null);
    assert.ok(results().every(active));
    assert.ok(results({archive:true}).every(m => !active(m) && m.score === null && !m.endpoint));
    assert.ok(results({status:'Preview'}).every(m => m.status==='Preview'));
    assert.equal(results({provider:'DeepSeek',required:['structured']}).length,0);
    assert.deepEqual(results({provider:'DeepSeek',required:['weights','image']}).map(m=>m.id),['deepseek-flash']);
});

test('sorting is numeric, null last and filtering does not rescale fit', () => {
    for (const [sort, metric] of [['context',m=>-m.context],['score',m=>m.score==null?Infinity:-m.score],
        ['cost',m=>m.cost??Infinity]]) {
        const values = results({sort}).map(metric);
        assert.deepEqual(values,[...values].sort((a,b)=>a-b));
    }
    const filtered = results({provider:'Google'});
    assert.deepEqual(filtered,results().filter(m=>m.provider==='Google'));
    const groups = results({grouped:true}).map(m=>m.provider);
    assert.deepEqual(groups,[...groups].sort((a,b)=>a.localeCompare(b)));
});

test('export uses correct wire format and hosted IDs', () => {
    for (const m of models.filter(m=>m.endpoint)) {
        for (const lang of ['curl','python','node']) {
            const code = snippet(m,lang);
            assert.ok(code.includes(m.apiId) && code.includes(m.endpoint));
            assert.equal(code.includes('x-api-key'),m.protocol==='messages');
            assert.equal(code.includes('"input"'),m.protocol==='responses');
        }
    }
    assert.throws(()=>snippet(model('gpt-5'),'curl'));
});
