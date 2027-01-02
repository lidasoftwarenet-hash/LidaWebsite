// Import { models, verified } from this module. All prices are USD per million
// text tokens. A null value or an absent tag is not a negative capability claim.
export const verified = '2026-12-28';

function entry(provider, name, apiId, context, maxOutput, rates, features, sources, options = {}) {
    const [input, output, cached] = rates ?? [null, null, null];
    return {
        id: apiId, apiId, provider, name, status: 'GA', verified, sources,
        context, maxOutput, input, output, cached, features: features.split(' ').filter(Boolean),
        ...options
    };
}

const oa = 'https://developers.openai.com/api/docs/';
const an = 'https://platform.claude.com/docs/en/';
const gg = 'https://ai.google.dev/gemini-api/docs/';
const mi = 'https://docs.mistral.ai/models/';
const ds = 'https://api-docs.deepseek.com/';
const x = 'https://docs.x.ai/developers/';
const q = 'https://www.alibabacloud.com/help/en/model-studio/';
const groq = 'https://console.groq.com/docs/';
const kimi = 'https://platform.kimi.ai/docs/';
const mini = 'https://platform.minimax.io/docs/';
const co = 'https://docs.cohere.com/docs/models';
const standard = 'reasoning tools structured image';

function gpt(version, tier, rates, tags = '') {
    const id = 'gpt-' + version + '-' + tier.toLowerCase();
    const older = version === '5.6';
    return entry('OpenAI', 'GPT-' + version + ' ' + tier, id, 1050000, 128000, rates,
        standard + ' ' + tags, [oa+'models/'+id, oa+'pricing', oa+'deprecations', oa+'changelog'], {
            endpoint: 'https://api.openai.com/v1/responses', protocol: 'responses',
            maxInput: ['6.3', '6.2'].includes(version) ? 922000 : null,
            tier: { above: 272000, input: rates[0]*2, output: rates[1]*1.5,
                cached: older ? null : rates[2]*2 }
        });
}

function claude(series, version, rates, tags = '', options = {}) {
    const id = 'claude-' + series.toLowerCase() + '-' + version.replace('.', '-') +
        (version === '4.5' ? '-20251001' : '');
    const small = version === '4.5';
    return entry('Anthropic', 'Claude '+series+' '+version, id, small ? 200000 : 1000000,
        small ? 64000 : 128000, rates, standard+' '+tags,
        ['about-claude/models/overview', 'about-claude/pricing', 'about-claude/model-deprecations',
            'release-notes/overview', 'build-with-claude/vision', 'build-with-claude/structured-outputs',
            'agents-and-tools/tool-use/overview'].map(path => an+path), {
            endpoint: 'https://api.anthropic.com/v1/messages', protocol: 'messages', ...options
        });
}

function gemini(name, id, rates, tags, options = {}) {
    return entry('Google', 'Gemini '+name, id, 1048576, 65536, rates,
        standard+' audio video pdf '+tags, [gg+'models/'+id, gg+'pricing', gg+'changelog', gg+'openai'], {
            endpoint: 'https://generativelanguage.googleapis.com/v1beta/openai/chat/completions',
            ...options
        });
}
const longDecode = { extendedOutput: 1048576, note: '65,536 standard. Long decode shares the 1,048,576 token window.' };
const flash = {
    future: { from: '2027-01-01', input: 1.5, output: 7.5, cached: 0.15 },
    note: 'Introductory rates end December 31, 2026.'
};

function seek(name, id, rates, tags) {
    return entry('DeepSeek', name, id, 1000000, 384000, rates, 'reasoning tools json coding agents weights '+tags,
        [ds+'quick_start/pricing', ds+'updates/', 'https://huggingface.co/deepseek-ai/'+name], {
            endpoint: 'https://api.deepseek.com/chat/completions',
            offPeakFactor: 0.5, note: 'Peak rates on weekdays 01–04 and 06–10 UTC except Chinese public holidays. JSON mode.'
        });
}

function grok(version, cached, tags = '') {
    const id = 'grok-'+version;
    return entry('xAI', 'Grok '+version, id, 500000, null, [2,6,cached], standard+' '+tags,
        [x+'models/'+id, x+'pricing', x+'quickstart'], {
            endpoint: 'https://api.grok.com/v1/responses', protocol: 'responses',
            tier: { above: 199999, input: 4, output: 12, cached: cached*2 },
            note: 'Long rate estimated at 200k total tokens.', tierIncludesOutput: true
        });
}

function qwen(name, input, output, tags, options = {}) {
    return entry('Qwen', name, name.toLowerCase(), 1000000, 128000,
        [input, output, null], 'reasoning tools structured '+tags,
        [q+'text-generation-model', q+'model-pricing', q+'models', q+'compatibility-of-openai-with-dashscope'], {
            host: 'Alibaba Cloud International',
            endpoint: 'https://{WorkspaceId}.ap-southeast-1.maas.aliyuncs.com/compatible-mode/v1/chat/completions',
            ...options
        });
}

function mistral(name, id, slug, context, max, rates, tags, status = 'GA') {
    return entry('Mistral', 'Mistral '+name, id, context, max, rates,
        'reasoning tools structured weights '+tags, [mi+slug, mi, 'https://docs.mistral.ai/inference/pricing'], {
            status, endpoint: 'https://api.mistral.ai/v1/chat/completions'
        });
}

function llama(name, id, context) {
    return entry('Meta', 'Llama 4 '+name, null, context, null, null, 'weights image tools coding agents',
        ['https://www.llama.com/docs/model-cards-and-prompt-formats/llama4/',
            'https://github.com/meta-llama/llama-models/blob/main/models/llama4/MODEL_CARD.md'],
        { id, host: 'Self-hosted', note: 'Llama 4 Community License. Output limits and costs depend on deployment.' });
}

function oss(size, rates, throughput) {
    const id = 'openai/gpt-oss-'+size+'b';
    return entry('OpenAI', 'GPT-OSS '+size+'B', id, 131072, 65536, rates,
        size === 20 ? 'weights reasoning agents coding tools structured fast' : 'weights reasoning agents coding tools structured', [groq+'model/'+id, groq+'models', groq+'openai'],
        { host: 'Groq', throughput, endpoint: 'https://api.groq.com/openai/v1/chat/completions' });
}

// Historical identifiers are for migration only. Do not reuse current replacement rates.
function archive(provider, name, id, status, source, note) {
    return entry(provider, name, id, null, null, null, '', provider === 'Mistral' && source !== mi ? [source, mi] : [source], { status, note });
}

export const models = [
    { ...gpt('6.3','Astra',[8,40,.4],'coding agents audio'), note: 'Video understanding uses the video_read tool.' },
    gpt('6.2','Sol',[2,10,.1],'coding agents'),
    gpt('6.1','Terra',[1,5,.05]),
    gpt('6','Luna',[.1,.5,.01]),
    gpt('6.2','Astra',[8,40,.4],'coding agents'),
    gpt('6.1','Sol',[2,10,.1],'coding agents'),
    gpt('6','Sol',[2,10,.2],'coding agents'),
    gpt('6','Astra',[10,50,1],'coding agents'),
    gpt('5.6','Sol',[5,30,.5]),
    gpt('5.6','Terra',[2,12,.2]),
    { ...gpt('5.6','Luna',[.2,1.2,.02]), note: 'Confirm access in the API model list for your account.' },

    claude('Fable','5.2',[8,40,.2],'agents'),
    claude('Opus','5.6',[4,20,.2],'coding agents'),
    claude('Sonnet','5.6',[2,10,.1],'coding agents fast'),
    claude('Haiku','5.5',[.1,.5,.01],'fast',{ tier: { above: 100000, input: .5, output: 2.5, cached: .05 } }),
    claude('Opus','5.5',[4,20,.2],'coding agents'),
    claude('Sonnet','5.5',[2,10,.1]),
    claude('Fable','5.1',[10,50,.25],'coding agents'),
    claude('Fable','5',[10,50,1]),
    claude('Opus','5',[5,25,.5]),
    claude('Opus','4.8',[5,25,.5]),
    claude('Sonnet','5',[2,10,.2]),
    claude('Sonnet','4.6',[3,15,.3]),
    claude('Haiku','4.5',[1,5,.1]),

    gemini('Carbon','gemini-4-carbon',[4,20,.2],'coding agents',longDecode),
    gemini('Neon','gemini-4-neon',[3,15,.15],'coding fast',longDecode),
    gemini('Helium','gemini-helium',[1.5,7.5,.075],'agents fast',longDecode),
    gemini('3.8 Flash','gemini-3.8-flash',[.75,3.75,.075],'coding agents fast',flash),
    gemini('3.6 Flash','gemini-3.6-flash',[.75,3.75,.075],'coding agents fast',flash),
    gemini('3.5 Flash-Lite','gemini-3.5-flash-lite',[.3,2.5,.03],'fast'),
    gemini('3.1 Flash-Lite','gemini-3.1-flash-lite',[.25,1.5,.025],'agents fast'),
    gemini('3.1 Pro Preview','gemini-3.1-pro-preview',[2,12,.2],'coding agents',
        { status: 'Preview', tier: { above: 200000, input: 4, output: 18, cached: .4 } }),

    seek('DeepSeek-V4.1-Flash-1214','deepseek-flash',[.3,1.2,.006],'image'),
    seek('DeepSeek-V4-Pro-0813','deepseek-v4-pro',[1.32,3.96,.044],''),
    grok('4.7',.5,'coding agents'),
    grok('4.6',.5),
    grok('4.5',.3),

    qwen('Qwen4-Max',1.5,4.5,'coding image video',{ maxOutput: 131072, extendedOutput: 262144,
        note: 'Non-thinking output limit shown. Thinking plus output can reach 262,144.' }),
    qwen('Qwen4-35B-A3B',.06,.36,'weights agents',{ maxOutput: null,
        sources: [q+'text-generation-model', q+'model-pricing','https://huggingface.co/Qwen/Qwen4-35B-A3B'] }),
    qwen('Qwen3.8-Flash',.15,.47,'fast image video'),
    qwen('Qwen3.7-Plus',.4,1.6,'image video',{ tier: { above: 256000, input: 1.2, output: 4.8, cached: null },
        note: 'List price before temporary discounts.' }),
    qwen('Qwen3.8-Max',2,6,'image video'),
    qwen('Qwen3.7-Max',2.5,7.5,'',{ maxOutput: null }),

    mistral('5 Flash','mistral-5-flash','mistral-5-flash',1000000,256000,[.21,.6,.025],'coding agents image','Preview'),
    mistral('5 Nano','mistral-5-nano','mistral-5-nano',1000000,256000,[.105,.3,.0125],'fast agents image coding','Preview'),
    mistral('Large 4','mistral-large-4-0','mistral-large-4-0',1000000,null,[.7,2.1,.07],'coding agents image'),
    mistral('Small 4','mistral-small-2603','mistral-small-4-0-26-03',256000,null,[.15,.6,null],'coding image'),
    entry('Z.ai','GLM-5.4','zai-glm-5-4',1000000,128000,[1.4,4.4,.18],'reasoning agents tools structured coding',
        [mi+'zai-glm-5-4','https://docs.mistral.ai/inference/pricing'], {
            host: 'Mistral', endpoint: 'https://api.mistral.ai/v1/chat/completions',
            note: 'Mistral lists text input only in the modality table. Image support is unclear.'
        }),
    llama('Scout','llama-4-scout',10000000),
    llama('Maverick','llama-4-maverick',1000000),
    oss(120,[.33,.71,.17],500),
    oss(20,[.17,.36,.09],1000),
    ...[false,true].map(fast => {
        const id = fast ? 'MiniMax-M4-Highspeed' : 'MiniMax-M4';
        return entry('MiniMax',id,id,1000000,256000,fast ? [1.6,6.2,.1] : [.8,3.1,.05],
            'reasoning tools image video coding '+(fast ? 'fast' : 'weights'),
            [mini+'guides/text-models-matrix', mini+'guides/pricing-paygo', mini+'guides/models-intro', mini+'api-reference/text-chat'],
            { endpoint: 'https://api.minimax.io/v1/chat/completions', note: 'Standard global hosting. Thinking counts toward output.' });
    }),
    entry('Moonshot AI','Kimi K3.2 Flash','kimi-k3.2-flash',1048576,null,[.3,1.2,.006],
        'fast reasoning tools coding agents image video',
        [kimi+'guide/kimi-k3-2-flash-quickstart', kimi+'models', kimi+'pricing/chat'],
        { endpoint: 'https://api.moonshot.ai/v1/chat/completions', note: 'Requires a funded account. Cache writes billed separately.' }),
    entry('Moonshot AI','Kimi K3.1 Pro','kimi-k3.1-pro',1048576,null,null,'reasoning tools coding agents image',
        [kimi+'guide/kimi-k3-1-pro-quickstart', kimi+'models', kimi+'pricing/chat'],
        { endpoint: 'https://api.moonshot.ai/v1/chat/completions', note: 'Requires a top-up of at least $1.' }),
    entry('Cohere','Command A+','command-a-plus-05-2026',128000,64000,null,'reasoning agents image fast',[co,'https://docs.cohere.com/docs/command-a-plus'],
        { endpoint: 'https://api.cohere.com/v2/chat', note: 'Free within key rate limits. Check quotas before estimating production cost.' }),
    entry('Cohere','Command A','command-a-03-2025',256000,8000,null,'agents tools rag',[co,'https://docs.cohere.com/docs/command-a','https://cohere.com/pricing'],
        { endpoint: 'https://api.cohere.com/v2/chat', note: 'Billed per token, but the official pricing page lists no price for it. Checked January 2, 2027.' }),
    entry('Cohere','Command R+ (08-2024)','command-r-plus-08-2024',128000,4000,[2.5,10,null],'',[co,'https://cohere.com/pricing'],
        { endpoint: 'https://api.cohere.com/v2/chat' }),

    ...['gpt-4.1','gpt-4.1-mini','gpt-4o'].map(id => archive('OpenAI',id.replace('gpt','GPT'),id,
        'Deprecated',oa+'deprecations','Scheduled shutdown January 14, 2027.')),
    ...['gpt-5','gpt-3.5-turbo','o4-mini'].map(id => archive('OpenAI',id.replace('gpt','GPT'),id,
        'Retired',oa+'deprecations','API shutdown in 2026.')),
    archive('Cohere','Command R+','command-r-plus','Deprecated',co,'Alias for command-r-plus-04-2024. Use the separate August 2024 version.'),
    archive('Anthropic','Claude 3.5 Sonnet','claude-3-5-sonnet-20241022','Retired',an+'about-claude/model-deprecations','Retired October 28, 2025.'),
    archive('Anthropic','Claude 2.1','claude-2.1','Retired',an+'about-claude/model-deprecations','Retired July 21, 2025.'),
    archive('DeepSeek','DeepSeek V4 Flash','deepseek-v4-flash','Retired',ds+'quick_start/pricing','Alias routes to deepseek-flash.'),
    archive('Google','Gemini 2.5 Flash','gemini-2.5-flash','Deprecated',gg+'deprecations','Routes to Gemini 3.5 Flash-Lite.'),
    archive('Google','Gemini 2.5 Pro','gemini-2.5-pro','Deprecated',gg+'deprecations','Routes to Gemini 3.8 Flash.'),
    archive('Perplexity','Perplexity Sonar','sonar','Retired','https://docs.perplexity.ai/docs/agent-api/migrate-from-sonar/overview',
        'Support ended September 27, 2026. Some requests still route to the Agent API.'),
    archive('Mistral','Mistral Large 2.0','mistral-large-2407','Retired',mi,'Retired March 30, 2025.'),
    archive('Mistral','Mistral Large 3','mistral-large-2512','Deprecated',mi+'mistral-large-3-25-12','Retirement scheduled April 30, 2027. Use Mistral Large 4.'),
    archive('Mistral','Mistral Medium 3.5','mistral-medium-3-5','Deprecated',mi+'mistral-medium-3-5-26-04','Retirement scheduled April 30, 2027. Use Mistral Large 4.'),
    archive('Mistral','Codestral 25.08','codestral-2508','Deprecated',mi+'codestral-25-08','Retirement scheduled December 31, 2026.')
];
