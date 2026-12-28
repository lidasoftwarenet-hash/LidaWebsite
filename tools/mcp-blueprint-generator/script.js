import { architecture, generate, normalize, scaffold } from './generator.js';
/**
 * MCP Blueprint Generator - Core Logic
 */

const SECTIONS = {
    TYPE: 'mcpType',
    STATE: 'stateModel',
    CONSUMER: 'consumer',
    EFFECTS: 'sideEffects',
    SIZE: 'expectedSize',
    LANGUAGE: 'language',
    PATTERN: 'pattern'
};

const state = {
    currentStep: 1,
    answers: normalize({})
};

const deployment = document.getElementById('deployment');
function updateDeployment() {
    state.answers.deployment = deployment.value;
    document.getElementById('deploymentHint').textContent = {
        local: 'The client starts a subprocess with local OS permissions.',
        remote: 'Use an HTTPS proxy and OAuth access tokens. The listener binds to loopback.',
        enterprise: 'Use a private gateway and require the mcp:internal scope on every request.'
    }[deployment.value];
    renderShareButtons();
}

// UI Elements
const progressBar = document.getElementById('progressBar');
const stepCards = document.querySelectorAll('.step-card');
const optionCards = document.querySelectorAll('.option-card');
const nextBtn = document.getElementById('nextBtn');
const prevBtn = document.getElementById('prevBtn');
const stepIndicator = document.getElementById('stepIndicator');
const stepDots = document.querySelectorAll('.step-dot');
const resultStep = document.getElementById('resultStep');
const wizardNav = document.getElementById('wizardNav');
const folderTree = document.getElementById('folderTree');
const fileTabs = document.getElementById('fileTabs');
const fileContent = document.getElementById('fileContent');
const restartBtn = document.getElementById('restartBtn');
const copyBtn = document.getElementById('copyBtn');
const downloadZipBtn = document.getElementById('downloadZipBtn');

const magicBashCode = document.getElementById('magicBashCode');
const mermaidDiagram = document.getElementById('mermaidDiagram');
const advicePanel = document.getElementById('advicePanel');
const adviceText = document.getElementById('adviceText');
const adviceTags = document.getElementById('adviceTags');
const resultTabs = document.querySelectorAll('.result-tab');
const tabViews = document.querySelectorAll('.tab-view');
const copyBashBtn = document.getElementById('copyBashBtn');
const loadingStep = document.getElementById('loadingStep');
const choiceSummary = document.getElementById('choiceSummary');
const aiMagicInput = document.getElementById('aiMagicInput');
const aiInferBtn = document.getElementById('aiInferBtn');
const aiFeedback = document.getElementById('aiFeedback');
const projectNameInput = document.getElementById('projectNameInput');
const projectAuthorInput = document.getElementById('projectAuthorInput');
const toastContainer = document.getElementById('toastContainer');

let generatedFiles = {};
let currentFile = null;
let isAssembling = false;
let diagramZoom = 1;
let diagramPan = { x: 0, y: 0 };


// Initialization
function init() {
    deployment.addEventListener('change', updateDeployment);
    optionCards.forEach(card => {
        card.setAttribute('role', 'button');
        card.tabIndex = 0;
        card.addEventListener('keydown', event => {
            if (event.key === 'Enter' || event.key === ' ') {
                event.preventDefault();
                card.click();
            }
        });
        card.addEventListener('click', () => {
            const step = card.closest('.step-card').dataset.step;
            const value = card.dataset.value;
            selectOption(step, value, card);
        });
    });

    nextBtn.addEventListener('click', nextStep);
    prevBtn.addEventListener('click', prevStep);
    restartBtn.addEventListener('click', restart);
    copyBtn.addEventListener('click', copyToClipboard);
    if (downloadZipBtn) downloadZipBtn.addEventListener('click', downloadAsZip);
    if (aiInferBtn) aiInferBtn.addEventListener('click', handleAIInference);
    if (aiMagicInput) {
        aiMagicInput.addEventListener('keypress', (e) => {
            if (e.key === 'Enter') handleAIInference();
        });
    }

    if (projectNameInput) projectNameInput.addEventListener('input', () => {
        state.answers.name = projectNameInput.value;
        renderShareButtons();
    });
    if (projectAuthorInput) projectAuthorInput.addEventListener('input', () => {
        state.answers.author = projectAuthorInput.value;
        renderShareButtons();
    });


    copyBashBtn.addEventListener('click', () => {
        navigator.clipboard.writeText(magicBashCode.textContent).then(() => {
            showToast("Bash scaffold command copied!", "success");
        });
    });


    resultTabs.forEach(tab => {
        tab.addEventListener('click', () => {
            const target = tab.dataset.tab;
            switchTab(target);
        });
    });

    // Option Card Spotlight & Cursor
    document.addEventListener('mousemove', (e) => {
        optionCards.forEach(card => {
            const rect = card.getBoundingClientRect();
            const x = e.clientX - rect.left;
            const y = e.clientY - rect.top;
            card.style.setProperty('--x', `${x}px`);
            card.style.setProperty('--y', `${y}px`);
        });
    });

    initDiagramControls();
    handleUrlState();
    updateDeployment();
    syncCards();
    updateUI();
}


/**
 * Share & Persist State via URL
 */
function getShareUrl() {
    const encoded = btoa(String.fromCharCode(...new TextEncoder().encode(JSON.stringify(normalize(state.answers)))));
    const url = new URL(window.location);
    url.hash = `config=${encoded}`;
    return url.href;
}

function shareConfig() {
    const shareUrl = getShareUrl();
    navigator.clipboard.writeText(shareUrl).then(() => {
        showToast("Shareable URL copied to clipboard!", "success");
    });
}

function renderShareButtons() {
    const shareContainer = document.getElementById('shareContainer');
    const desktopButtons = document.getElementById('desktop-share-buttons');
    if (!shareContainer || !desktopButtons) return;

    const shareUrl = getShareUrl();
    const shareText = `Check out my customized MCP Server architecture on LiDa MCP Blueprint Generator!`;
    const shareTitle = `MCP Server Blueprint: ${state.answers.name || 'Architecture'}`;

    shareContainer.classList.remove('hidden');
    desktopButtons.innerHTML = `
        <a href="https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(shareUrl)}" target="_blank" class="social-share-btn share-fb">
            <svg class="w-4 h-4" fill="currentColor" viewBox="0 0 24 24"><path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z"/></svg>
            Facebook
        </a>
        <a href="https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(shareUrl)}" target="_blank" class="social-share-btn share-li">
            <svg class="w-4 h-4" fill="currentColor" viewBox="0 0 24 24"><path d="M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433c-1.144 0-2.063-.926-2.063-2.065 0-1.138.92-2.063 2.063-2.063 1.14 0 2.064.925 2.064 2.063 0 1.139-.925 2.065-2.064 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z"/></svg>
            LinkedIn
        </a>
        <a href="https://twitter.com/intent/tweet?url=${encodeURIComponent(shareUrl)}&text=${encodeURIComponent(shareText)}" target="_blank" class="social-share-btn share-tw">
            <svg class="w-4 h-4" fill="currentColor" viewBox="0 0 24 24"><path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z"/></svg>
            X
        </a>
        <button class="social-share-btn share-copy" id="shareCopyBtn">
            <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z"/></svg>
            Copy Link
        </button>
    `;

    document.getElementById('shareCopyBtn').onclick = shareConfig;

    // Mobile support
    if (navigator.share && /Android|iPhone|iPad|iPod/i.test(navigator.userAgent)) {
        const mobileBtn = document.createElement('button');
        mobileBtn.className = 'social-share-btn bg-gradient-to-r from-blue-600 to-indigo-600';
        mobileBtn.innerHTML = `<span>↗️</span> Mobile Share`;
        mobileBtn.onclick = async () => {
            try {
                await navigator.share({ title: shareTitle, text: shareText, url: shareUrl });
            } catch (err) { if (err.name !== 'AbortError') console.error(err); }
        };
        desktopButtons.prepend(mobileBtn);
    }
}


function handleUrlState() {
    const hash = window.location.hash;
    if (hash.startsWith('#config=')) {
        try {
            const encoded = hash.slice(8);
            if (encoded.length > 4096) return;
            const bytes = Uint8Array.from(atob(encoded), c => c.charCodeAt(0));
            state.answers = normalize(JSON.parse(new TextDecoder().decode(bytes)));
            deployment.value = state.answers.deployment;
            if (state.answers.name && projectNameInput) projectNameInput.value = state.answers.name;
            if (state.answers.author && projectAuthorInput) projectAuthorInput.value = state.answers.author;

            showToast("Configuration loaded from URL", "success");

        } catch (e) {
            console.error("Failed to decode URL state", e);
        }
    }
}


/**
 * Professional Toast System
 */
function showToast(message, type = 'success') {
    const toast = document.createElement('div');
    toast.className = 'toast animate-fade-in-right';
    const icon = type === 'success' ? '✨' : '⚠️';
    toast.innerHTML = `<span>${icon}</span> <span>${message}</span>`;
    toastContainer.appendChild(toast);
    setTimeout(() => {
        toast.style.opacity = '0';
        toast.style.transform = 'translateY(10px)';
        setTimeout(() => toast.remove(), 300);
    }, 3000);
}

function initDiagramControls() {
    const zoomIn = document.getElementById('zoomIn');
    const zoomOut = document.getElementById('zoomOut');
    const zoomReset = document.getElementById('zoomReset');
    const diagram = document.getElementById('mermaidDiagram');

    if (!zoomIn) return;

    zoomIn.onclick = () => { diagramZoom += 0.1; applyDiagramTransform(); };
    zoomOut.onclick = () => { diagramZoom = Math.max(0.2, diagramZoom - 0.1); applyDiagramTransform(); };
    zoomReset.onclick = () => { diagramZoom = 1; diagramPan = { x: 0, y: 0 }; applyDiagramTransform(); };

    let isDragging = false;
    let lastPos = { x: 0, y: 0 };

    diagram.parentElement.onmousedown = (e) => {
        isDragging = true;
        lastPos = { x: e.clientX, y: e.clientY };
    };

    window.onmousemove = (e) => {
        if (!isDragging) return;
        const dx = e.clientX - lastPos.x;
        const dy = e.clientY - lastPos.y;
        diagramPan.x += dx;
        diagramPan.y += dy;
        lastPos = { x: e.clientX, y: e.clientY };
        applyDiagramTransform();
    };

    window.onmouseup = () => isDragging = false;
}

function applyDiagramTransform() {
    const diagram = document.getElementById('mermaidDiagram');
    if (diagram) {
        diagram.style.transform = `translate(${diagramPan.x}px, ${diagramPan.y}px) scale(${diagramZoom})`;
    }
}


function syncCards() {
    const dataOnly = state.answers.mcpType === 'data-only';
    if (dataOnly) state.answers.sideEffects = 'none';
    optionCards.forEach(card => {
        const key = Object.values(SECTIONS)[Number(card.closest('.step-card').dataset.step) - 1];
        const selected = state.answers[key] === card.dataset.value;
        card.classList.toggle('selected', selected);
        card.setAttribute('aria-pressed', String(selected));
        card.setAttribute('aria-disabled', String(dataOnly && card.dataset.value === 'controlled'));
    });
}

function selectOption(step, value, card) {
    if (card.getAttribute('aria-disabled') === 'true') return;
    const sectionKey = Object.values(SECTIONS)[step - 1];
    state.answers[sectionKey] = value;

    syncCards();
    nextBtn.disabled = !state.answers[Object.values(SECTIONS)[state.currentStep - 1]];
    renderShareButtons(); // Update share URL with new choice
}


function nextStep() {
    if (state.currentStep < 7) {
        state.currentStep++;
        updateUI();
    } else {
        generateBlueprint();
    }
}

function prevStep() {
    if (state.currentStep > 1) {
        state.currentStep--;
        updateUI();
    }
}

function updateUI() {
    const isResult = state.currentStep > 7;

    // Progress
    const totalSteps = 7;
    const progress = (Math.min(state.currentStep, totalSteps) / totalSteps) * 100;
    progressBar.style.width = `${progress}%`;

    // Cards
    stepCards.forEach(card => {
        const step = parseInt(card.dataset.step);
        if (!isNaN(step)) {
            card.classList.toggle('active', step === state.currentStep);
        }
    });

    // Buttons
    if (state.currentStep === 1) {
        prevBtn.classList.add('opacity-0', 'pointer-events-none');
    } else {
        prevBtn.classList.remove('opacity-0', 'pointer-events-none');
    }

    if (state.currentStep === 7) {
        nextBtn.textContent = 'Generate Blueprint';
    } else {
        nextBtn.textContent = 'Next';
    }

    // Dots
    stepDots.forEach((dot, idx) => {
        dot.classList.remove('active', 'completed');
        if (idx + 1 === state.currentStep) dot.classList.add('active');
        if (idx + 1 < state.currentStep) dot.classList.add('completed');
    });

    const sectionKey = Object.values(SECTIONS)[state.currentStep - 1];
    nextBtn.disabled = !state.answers[sectionKey];

    stepIndicator.textContent = `Step ${state.currentStep} of ${totalSteps}`;

    if (isResult && !isAssembling && resultStep && !resultStep.classList.contains('active')) {
        isAssembling = true;
        if (wizardNav) wizardNav.classList.add('hidden');

        // Show loading simulation
        if (loadingStep) {
            loadingStep.classList.add('active');
            const activeSteps = document.querySelectorAll('.step-card.active');
            activeSteps.forEach(s => { if (s && s.id !== 'loadingStep') s.classList.remove('active'); });
        }

        setTimeout(() => {
            if (loadingStep) loadingStep.classList.remove('active');
            if (resultStep) resultStep.classList.add('active');
            renderChoiceSummary();
            renderShareButtons();
            // Final dot state

            stepDots.forEach(dot => { if (dot) dot.classList.add('completed'); });
            isAssembling = false;
        }, 1200);
    }
}

function restart() {
    state.currentStep = 1;
    state.answers = normalize({});
    projectNameInput.value = projectAuthorInput.value = aiMagicInput.value = '';
    deployment.value = 'local';
    document.querySelectorAll('.ai-pick-badge').forEach(b => b.remove());
    history.replaceState(null, '', location.pathname + location.search);
    updateDeployment();
    syncCards();
    switchTab('files');
    resultStep.classList.remove('active');
    wizardNav.classList.remove('hidden');
    updateUI();
}

// Blueprint Generation Logic
function generateBlueprint() {
    const a = architecture(state.answers);
    generatedFiles = generate(state.answers);
    folderTree.textContent = [a.name + '/', ...Object.keys(generatedFiles).map(path => '  ' + path)].join('\n');
    renderAdvice(a);
    magicBashCode.textContent = scaffold(generatedFiles, a.name);
    renderDiagram(a);
    switchTab('files');

    renderTabs();
    state.currentStep = 8; // Show result
    updateUI();
    showToast("Architecture Blueprint Finalized", "success");
}


function switchTab(tabName) {
    resultTabs.forEach(t => t.classList.toggle('active', t.dataset.tab === tabName));
    tabViews.forEach(v => {
        v.classList.toggle('active', v.id === tabName + 'View' || (tabName === 'files' && v.id === 'structureView'));
        if (v.id.includes('View')) {
            v.classList.toggle('hidden', !(v.id === tabName + 'View'));
        }
    });

    // StructureView visibility management
    document.getElementById('structureView').classList.toggle('hidden', tabName !== 'files');
}

function renderAdvice(a) {
    advicePanel.classList.remove('hidden');
    adviceText.textContent = [
        a.description,
        a.remote ? 'Configure the issuer, audience and public key before starting behind a TLS gateway.' : 'Use an unprivileged launcher. Keep logs on stderr.',
        a.write ? 'Each queue entry requires an independent operator grant.' : 'No write tool is exposed.',
        a.stateful ? 'Workflow counters are process-local and reset on restart.' : '',
        'Run ' + (a.ts ? 'npm test' : 'python test.py') + ' after installing dependencies.'
    ].join(' ');
    const tags = [a.remote ? 'Streamable HTTP' : 'stdio', a.ts ? 'Zod' : 'Pydantic', 'MCP 2026-07-28'];
    adviceTags.innerHTML = tags.map(t => `<span class="px-2 py-1 rounded-md bg-blue-500/20 text-xs text-blue-300">${t}</span>`).join('');
}

async function renderDiagram(a) {
    const source = { database: 'Read-only SQLite', 'rest-bridge': 'HTTPS REST API', librarian: 'Document library',
        executor: 'Job preview', 'pure-logic': 'Local transformation' }[a.pattern];
    const code = `graph TD
    Client[${a.consumer === 'agent' ? 'Agent' : a.consumer === 'human' ? 'Developer' : 'Developer and agent'}] ${a.remote ?
        '-->|Streamable HTTP| Gateway[' + (a.enterprise ? 'Internal TLS and OAuth scope checks' : 'TLS and OAuth') + '] --> Server' :
        '-->|stdio| Server'}
    Server[MCP discovery and validation] --> Prompt[Review prompt]
    ${a.tools ? 'Server --> Lookup[Lookup tool] --> Domain' : ''}
    ${a.resources ? 'Server --> Sample[Demo resource] --> Domain' : ''}
    Domain[${source}]
    ${a.stateful ? 'Domain --> State[Bounded workflow counters]' : ''}
    ${a.write ? 'Server --> Write[Enqueue tool] --> Grant[Operator grant] --> Queue[Job queue]' : ''}
    style Server fill:#3b82f6,color:#fff`;
    mermaidDiagram.textContent = code;
    if (!window.mermaid) return;
    try {
        const { svg } = await window.mermaid.render('mermaid-svg', code);
        mermaidDiagram.innerHTML = svg;
    } catch (error) { console.warn('Diagram unavailable', error); }
}

function renderTabs() {
    fileTabs.innerHTML = '';
    const filenames = Object.keys(generatedFiles);

    filenames.forEach((filename, index) => {
        const btn = document.createElement('button');
        btn.className = `px-4 py-2 text-xs font-bold rounded-lg border border-white/10 transition-all whitespace-nowrap ${index === 0 ? 'bg-blue-500/20 border-blue-500/50 text-blue-300' : 'bg-white/5 text-muted hover:text-white'}`;
        btn.textContent = filename;
        btn.onclick = () => selectFile(filename, btn);
        fileTabs.appendChild(btn);

        if (index === 0) selectFile(filename, btn);
    });
}

function selectFile(filename, btn) {
    currentFile = filename;
    document.querySelectorAll('#fileTabs button').forEach(b => {
        b.className = 'px-4 py-2 text-xs font-bold rounded-lg border border-white/10 transition-all whitespace-nowrap bg-white/5 text-muted hover:text-white';
    });
    btn.className = 'px-4 py-2 text-xs font-bold rounded-lg border border-blue-500/50 transition-all whitespace-nowrap bg-blue-500/20 text-blue-300';

    fileContent.textContent = generatedFiles[filename];
    fileContent.className = filename.endsWith('.ts') ? 'language-typescript' : (filename.endsWith('.py') ? 'language-python' : 'language-markdown');
    delete fileContent.dataset.highlighted;
    window.hljs?.highlightElement(fileContent);
}

function copyToClipboard() {
    if (!currentFile) return;
    navigator.clipboard.writeText(generatedFiles[currentFile]).then(() => {
        showToast(`Copied ${currentFile} to clipboard`, "success");
    });
}


/**
 * ZIP Export Feature
 */
async function downloadAsZip() {
    if (!window.JSZip) {
        alert("JSZip not loaded yet. Please try again in a moment.");
        return;
    }

    const zip = new JSZip();
    const projectFolder = zip.folder(architecture(state.answers).name);

    // Add all generated files to the zip
    Object.entries(generatedFiles).forEach(([filename, content]) => {
        projectFolder.file(filename, content);
    });

    try {
        const content = await zip.generateAsync({ type: "blob" });
        const url = URL.createObjectURL(content);
        const a = document.createElement("a");
        a.href = url;
        a.download = `mcp-server-blueprint-${Date.now()}.zip`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);

        // UI Feedback
        const original = downloadZipBtn.innerHTML;
        downloadZipBtn.innerHTML = "✅ Downloaded!";
        setTimeout(() => downloadZipBtn.innerHTML = original, 3000);
    } catch (err) {
        console.error("ZIP Generation Errors:", err);
        alert("Failed to generate ZIP. Check console for details.");
    }
}

/**
 * AI Intent Inference
 */
function handleAIInference() {
    const text = aiMagicInput.value.toLowerCase();
    if (!text.trim()) return;

    aiFeedback.style.opacity = '1';
    aiFeedback.textContent = "✨ Analyzing intent patterns...";

    setTimeout(() => {
        const recommendations = {
            language: text.match(/python|\bpy\b|fastapi/) ? 'python' : (text.match(/typescript|\bts\b|node|javascript|\bjs\b/) ? 'typescript' : null),
            mcpType: /hybrid|both/.test(text) ? 'hybrid' : /action|write|post|tool|exec/.test(text) ? 'action-only' : /fetch|resource|data/.test(text) ? 'data-only' : null,
            sideEffects: /read.only/.test(text) ? 'none' : /write|enqueue|queue/.test(text) ? 'controlled' : null,
            stateModel: /stateful|memory|remember/.test(text) ? 'stateful' : /stateless|pure|lambda/.test(text) ? 'stateless' : null,
            pattern: /sqlite|database|\bdb\b/.test(text) ? 'database' : /bridge|api|rest/.test(text) ? 'rest-bridge' : /rag|search|docs|retrieval|librarian/.test(text) ? 'librarian' : /exec|task|job|loop/.test(text) ? 'executor' : /logic|pure|math/.test(text) ? 'pure-logic' : null,
            consumer: text.match(/agent|autonomous|programmatic/) ? 'agent' : (text.match(/human|chat|developer/) ? 'human' : null),
            expectedSize: text.match(/large|enterprise|complex|ddd/) ? 'large' : (text.match(/small|mvp|tiny/) ? 'small' : (text.match(/medium|standard/) ? 'medium' : null))
        };

        // UI Feedback: Show badges
        document.querySelectorAll('.ai-pick-badge').forEach(b => b.remove());

        const target = /enterprise|internal/.test(text) ? 'enterprise' : /remote|http/.test(text) ? 'remote' : /local|stdio/.test(text) ? 'local' : null;
        if (target) {
            deployment.value = target;
            updateDeployment();
        }
        let foundAny = Boolean(target);
        Object.entries(recommendations).forEach(([section, value]) => {
            if (!value) return;
            foundAny = true;

            const card = document.querySelector(`.option-card[data-value="${value}"]`);
            if (card) {
                const badge = document.createElement('div');
                badge.className = 'ai-pick-badge';
                badge.innerHTML = '<span>✨</span> AI Pick';
                card.appendChild(badge);

                // Auto-select and move to that step? No, let user confirm, but maybe auto-select
                const step = card.closest('.step-card').dataset.step;
                selectOption(parseInt(step), value, card);
            }
        });

        aiFeedback.textContent = foundAny ? "✨ Configuration optimized for your intent!" : "✨ Hint: Specify language (Python/TS) or pattern (RAG/API).";
        setTimeout(() => aiFeedback.style.opacity = '0', 3000);
    }, 800);
}

document.addEventListener('DOMContentLoaded', init);

function renderChoiceSummary() {
    choiceSummary.innerHTML = '';
    choiceSummary.classList.remove('hidden');

    Object.entries(normalize(state.answers)).forEach(([key, value]) => {
        if (!value) return;
        const tag = document.createElement('div');
        tag.className = 'px-3 py-1 rounded-full bg-white/5 border border-white/10 flex items-center gap-2';
        tag.textContent = key + ' · ' + value;
        choiceSummary.appendChild(tag);
    });
}


