import { models, verified } from './data.js';
import { active, profiles, evaluate, select } from './engine.js';
import { snippet } from './snippets.js';

const byId = id => document.getElementById(id);
const all = selector => [...document.querySelectorAll(selector)];
const number = n => n == null ? 'Unknown' : n.toLocaleString('en-US');
const money = n => n == null ? 'Unknown' : n > 0 && n < .0001 ? '&lt; $0.0001' : '$'+n.toFixed(4);
const rate = n => n == null ? '—' : '$'+Number(n.toFixed(6));
const tags = {
    coding: 'Coding', reasoning: 'Reasoning', agents: 'Agents', tools: 'Tool calling',
    structured: 'Structured outputs', json: 'JSON mode', image: 'Image', audio: 'Audio',
    video: 'Video', pdf: 'PDF', weights: 'Open weights / local', fast: 'Speed focus', rag: 'RAG'
};
const describe = list => list.map(key => tags[key]).join(' · ') || 'None verified';
const selected = new Set();
let archive = false;
let grouped = false;
let paste = false;
let exportModel;

function workload() {
    const input = paste ? Math.ceil(byId('textInput').value.length / 4) : byId('locInput').value * 12;
    const weights = { fit: +byId('weightIntel').value, speed: +byId('weightSpeed').value, cost: +byId('weightCost').value };
    return {
        input, weights, output: +byId('output').value, runs: +byId('runsInput').value,
        cache: +byId('cache').value, offPeak: byId('period').value === 'Off-peak',
        profile: byId('profile').value, date: new Date().toISOString().slice(0,10)
    };
}

function sources(m) {
    return `<details><summary>Sources (${m.sources.length})</summary>
        ${m.sources.map(url => `<a target="_blank" rel="noopener" href="${url}">${new URL(url).hostname} / ${url.split('/').pop()}</a>`).join('')}
        Verified ${m.verified}</details>`;
}

function card(m, top) {
    const badge = (label, style) => `<span class="badge badge-${style}">${label}</span>`;
    const stat = (label, value) => `<div class="stat-item"><div class="stat-label">${label}</div><div class="stat-val">${value}</div></div>`;
    return `<article class="model-card" id="card-${m.id}">
        <div class="card-identity">
            <div class="model-name">${m.name}</div>
            <div class="model-provider">${m.provider}${m.host ? ' · '+m.host : ''}</div>
            <div class="badge-list">
                ${badge(m.status, archive ? 'deprecated' : m.status === 'GA' ? 'fast' : 'cheap')}
                ${top ? badge('Top fit', 'pro') : ''}
                ${m.features.includes('weights') ? badge('Open weights','fast') : ''}
            </div>
            ${archive ? '' : `<label class="compare-check"><input type="checkbox" data-compare="${m.id}"
                ${selected.has(m.id) ? 'checked' : ''}>Compare</label>`}
        </div>
        <div class="card-stats">
            ${archive ? '' : `<div class="stat-row">
                ${stat('Est. cost', money(m.cost))}${stat('Context', number(m.context))}
                ${stat('Est. fit', m.score == null ? '—' : Math.round(m.score)+'/100')}
            </div>
            <div class="details-grid">
                <div class="detail-list"><h4>Documented</h4>${describe(m.features)}</div>
                <div class="detail-list"><h4>USD / 1M tokens</h4>
                    Input ${rate(m.prices.input)} · Output ${rate(m.prices.output)} · Cache read ${rate(m.prices.cached)}</div>
            </div>
            <div>Max output ${number(m.maxOutput)}${m.maxInput ? ' · Max input '+number(m.maxInput) : ''}
                ${m.throughput ? ' · Groq reports ~'+m.throughput+' tokens/s' : ''}
                ${m.reason ? `<div class="warning">${m.reason} · Unranked</div>` : ''}
            </div>`}
            <div class="hint"><code>${m.apiId ?? 'Local weights'}</code>
                ${m.note ? '<div>'+m.note+'</div>' : ''}
                ${m.tier ? '<div>Rate changes above '+number(m.tier.above)+(m.tierIncludesOutput ? ' total' : ' input')+' tokens.</div>' : ''}
                ${sources(m)}
            </div>
        </div>
        <div class="card-actions">
            ${!archive && m.endpoint ? `<button class="btn btn-primary" data-api="${m.id}">Get API Config</button>` : ''}
            <a href="${m.sources[0]}" class="btn btn-link" target="_blank" rel="noopener">Documentation ↗</a>
        </div>
    </article>`;
}

function renderChart(results) {
    const rows = results.filter(m => m.cost != null && m.context != null && m.maxOutput != null).slice(0,5);
    const max = Math.max(0, ...rows.map(m => m.cost));
    byId('chartArea').hidden = !rows.length;
    byId('chartBars').innerHTML = rows.map(m => `
        <button class="chart-row" data-scroll="${m.id}">
            <span class="chart-label">${m.name}</span>
            <span class="chart-bar-bg"><span class="chart-bar-fill" style="width:${max ? 100*m.cost/max : 0}%"></span></span>
            <span class="chart-value">${money(m.cost)}</span>
        </button>`).join('');
}

function render() {
    const job = workload();
    byId('locDisplay').textContent = number(+byId('locInput').value)+' lines';
    byId(paste ? 'realTokenDisplay' : 'tokenDisplay').textContent = '~'+number(job.input)+' tokens';
    byId('val-intel').textContent = job.weights.fit;
    byId('val-speed').textContent = job.weights.speed;
    byId('val-cost').textContent = job.weights.cost;
    const invalid = all('main input[type=number]').some(el => !el.value || !el.validity.valid);
    byId('compare').disabled = invalid;
    if (invalid && !archive) {
        byId('summary').textContent = 'Check output, runs and cache. Enter whole numbers within range.';
        byId('resultsArea').replaceChildren();
        renderChart([]);
        return;
    }
    const sort = byId('sort').value;
    const results = select(models, job, {
        archive, grouped, sort, provider: byId('provider').value, status: byId('status').value,
        required: all('#features input:checked').map(el => el.value)
    });
    byId('summary').textContent = (results.length ? results.length+' results' : 'No matches. Adjust filters.') +
        (archive ? '' : ' · Task fit checks '+describe(profiles[job.profile])+'. A dash means unverified.');
    renderChart(results);
    let last;
    byId('resultsArea').innerHTML = results.map(m => {
        const heading = grouped && m.provider !== last ? `<h2>${m.provider}</h2>` : '';
        last = m.provider;
        const top = !grouped && sort === 'score' && m.score > 0 && m.score === results[0].score;
        return heading + card(m, top);
    }).join('');
}

function compare() {
    const rows = [...selected].map(id => evaluate(models.find(m => m.id === id), workload()));
    const fields = {
        Provider: m => [m.provider,m.host].filter(Boolean).join(' · '),
        Availability: m => m.status, 'API ID': m => m.apiId ?? 'Local weights',
        'Est. cost': m => money(m.cost), 'Est. fit': m => m.reason || Math.round(m.score)+'/100',
        Context: m => number(m.context), 'Max output': m => number(m.maxOutput),
        'Input / 1M': m => rate(m.prices.input), 'Output / 1M': m => rate(m.prices.output),
        'Cache / 1M': m => rate(m.prices.cached), 'Task matches': m => describe(m.matched),
        Documented: m => describe(m.features), Notes: m => m.note || '—', Evidence: sources
    };
    byId('compareContent').innerHTML = `<div class="compare-grid-wrapper"><table class="premium-compare-table">
        <thead><tr><th>Model</th>${rows.map(m => `<th>${m.name}</th>`).join('')}</tr></thead>
        <tbody>${Object.entries(fields).map(([label, value]) => `<tr><th>${label}</th>
            ${rows.map(m => `<td>${value(m)}</td>`).join('')}</tr>`).join('')}</tbody>
    </table></div>`;
    byId('compareModal').style.display = 'flex';
}

function updateBar() {
    byId('compareCount').textContent = selected.size;
    byId('compareBar').classList.toggle('visible', selected.size > 0);
    byId('compareBar').inert = !selected.size;
}

function changeTab() {
    byId('status').replaceChildren(new Option('All statuses',''),
        ...(archive ? ['Deprecated','Retired'] : ['GA','Preview']).map(label => new Option(label,label)));
    if (!archive) byId('status').value = 'GA';
    byId('requirements').hidden = archive;
    byId('sort').disabled = archive;
}

function activate(key, value) {
    all('button[data-'+key+']').forEach(el => el.classList.toggle('active',el.dataset[key] === value));
}

function showExport(lang) {
    activate('lang',lang);
    byId('modalModelName').textContent = exportModel.name;
    byId('configNote').textContent = 'Set API_KEY in your environment.' +
        (exportModel.endpoint.includes('{WorkspaceId}') ? ' Replace {WorkspaceId} with your Alibaba Cloud workspace ID.' : '');
    byId('modalCode').textContent = snippet(exportModel,lang);
    byId('modalCode').dataset.lang = lang.toUpperCase();
    byId('apiModal').style.display = 'flex';
}

byId('resultsArea').addEventListener('change', ({target}) => {
    const id = target.dataset.compare;
    if (!id) return;
    if (!target.checked) selected.delete(id);
    else if (selected.size < 3) selected.add(id);
    else {
        target.checked = false;
        showToast('Select up to three models.', 'warning');
    }
    updateBar();
});

document.addEventListener('click', async event => {
    const button = event.target.closest('button');
    if (!button) return;
    const { tab, mode, view, preset, scroll, api, lang } = button.dataset;
    if (tab) {
        archive = tab === 'legacy';
        activate('tab',tab);
        changeTab();
    } else if (mode) {
        paste = mode === 'text';
        activate('mode',mode);
        byId('inputToggle').classList.toggle('right',paste);
        byId('input-slider-group').classList.toggle('hidden',paste);
        byId('input-text-group').classList.toggle('hidden',!paste);
    } else if (view) {
        grouped = view === 'providers';
        activate('view',view);
        byId('viewToggle').classList.toggle('right',grouped);
    } else if (preset) {
        const presets = { coding:[90,40,20], chatbot:[60,90,50], rag:[70,70,40], cheap:[0,0,100] };
        [byId('weightIntel').value,byId('weightSpeed').value,byId('weightCost').value] = presets[preset];
        byId('profile').value = preset === 'cheap' ? 'general' : preset;
        byId('sort').value = 'score';
    } else if (button.id === 'clear') {
        selected.clear();
        updateBar();
    } else if (button.id === 'compare') return compare();
    else if (scroll) return scrollToModel(scroll);
    else if (api) {
        exportModel = models.find(m => m.id === api);
        return showExport('curl');
    } else if (lang) return showExport(lang);
    else if (button.matches('.close-btn')) {
        button.closest('.modal-overlay').style.display = 'none';
        return;
    } else if (button.id === 'copy') {
        try {
            await navigator.clipboard.writeText(byId('modalCode').textContent);
            showToast('Copied to clipboard.', 'success');
        } catch { showToast('Select the snippet to copy manually.', 'warning'); }
        return;
    } else return;
    render();
});

function scrollToModel(id) {
    const el = document.getElementById('card-' + id);
    if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'center' });
        el.classList.add('highlight');
        setTimeout(() => el.classList.remove('highlight'), 1500);
    }
}

function showToast(message, type = 'info') {
    const container = document.getElementById('toastContainer');
    if (!container) return;

    const toast = document.createElement('div');
    toast.className = `toast toast-${type}`;
    
    let iconSvg = '';
    if (type === 'warning') {
        iconSvg = `<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2"><path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"></path><line x1="12" y1="9" x2="12" y2="13"></line><line x1="12" y1="17" x2="12.01" y2="17"></line></svg>`;
    } else if (type === 'error') {
        iconSvg = `<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"></circle><line x1="15" y1="9" x2="9" y2="15"></line><line x1="9" y1="9" x2="15" y2="15"></line></svg>`;
    } else if (type === 'success') {
        iconSvg = `<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"></path><polyline points="22 4 12 14.01 9 11.01"></polyline></svg>`;
    } else {
        iconSvg = `<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"></circle><line x1="12" y1="16" x2="12" y2="12"></line><line x1="12" y1="8" x2="12.01" y2="8"></line></svg>`;
    }

    toast.innerHTML = `
        <div class="toast-icon">${iconSvg}</div>
        <div class="toast-message">${message}</div>
    `;

    container.appendChild(toast);

    // Trigger reflow to ensure the transition runs
    void toast.offsetWidth;
    toast.classList.add('toast-show');

    // Auto-remove after 4 seconds
    setTimeout(() => {
        toast.classList.remove('toast-show');
        setTimeout(() => {
            if (toast.parentNode) {
                toast.parentNode.removeChild(toast);
            }
        }, 400); // Wait for transition
    }, 4000);
}


for (const el of all('.verified')) el.textContent = verified;
const current = models.filter(active);
const providers = new Set(current.map(m => m.provider));
byId('stat-active').textContent = current.length;
byId('stat-legacy').textContent = models.length-current.length;
byId('stat-providers').textContent = providers.size;
byId('tab-active-count').textContent = '('+current.length+')';
byId('tab-legacy-count').textContent = '('+(models.length-current.length)+')';
for (const name of [...new Set(models.map(m => m.provider))].sort()) byId('provider').add(new Option(name,name));
byId('features').innerHTML = Object.entries(tags).map(([value,label]) =>
    `<label><input type="checkbox" value="${value}">${label}</label>`).join('');
document.querySelector('main').addEventListener('input', event => {
    if (!event.target.dataset.compare) render();
});
document.addEventListener('keydown', event => {
    if (event.key === 'Escape') all('.modal-overlay').forEach(el => el.style.display = 'none');
});
changeTab();
updateBar();
render();
if (window.initShareButton) window.initShareButton({
    title: 'ModelScanner Pro - Compare AI Models for Devs',
    text: 'Compare costs, context windows, and capabilities.',
    url: window.location.href
});
