const GROUP_BY_ACTIVE_VALUE = {
  projects: 'tools',
  guides: 'learn',
  'interview-prep': 'learn',
  engineering: 'about',
};
const SAVED_ITEMS_KEY = 'lida_site_saved_items';
const NAVIGATION_HEIGHT = '64px';
const DESKTOP_QUERY = '(min-width: 1024px)';
const COPIED_MESSAGE_DURATION = 2000;

class SiteNavV2 extends HTMLElement {
  constructor() {
    super();
    this.attachShadow({ mode: 'open' });
  }

  static get observedAttributes() {
    return ['active'];
  }

  connectedCallback() {
    document.body.style.paddingTop = NAVIGATION_HEIGHT;
    this.render();
    this.setupMenus();
    this.setupSearch();
    this.setupShare();
    this.setupSaveButton();
    this.updateActiveState();
    this.revealWhenReady();
  }

  attributeChangedCallback(name, oldValue, newValue) {
    if (oldValue !== newValue) this.updateActiveState();
  }

  render() {
    this.shadowRoot.innerHTML = `
      <style>
        /* Applied before the stylesheet arrives, so the page never shifts */
        :host { display: block; position: absolute; top: 0; left: 0; width: 100%; min-height: ${NAVIGATION_HEIGHT}; z-index: 1000; }
        .nav-pending { position: fixed; visibility: hidden; }
      </style>
      <link rel="stylesheet" href="/components/site-nav-v2.css">
      <nav class="nav-header nav-pending" aria-label="Main navigation">
        <div class="nav-container">
          <a href="/" class="nav-logo-link" aria-label="LiDa Software home">
            <img src="/logo-96.png" alt="" width="32" height="32">
            <span>LiDa Software</span>
          </a>

          <ul class="nav-links" id="navLinks">
            <li class="nav-group" data-nav-group="tools">
              <button type="button" class="nav-group-button" aria-expanded="false" aria-controls="menu-tools">Tools<svg class="nav-chevron" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg></button>
              <div class="nav-menu" id="menu-tools">
                <div class="nav-menu-column">
                  <p class="nav-menu-heading" id="menu-tools-built-by-lida">Built by LiDa</p>
                  <ul aria-labelledby="menu-tools-built-by-lida">
                    <li><a href="/tools/toolSList/tools"><span class="nav-link-title">All LiDa tools</span><span class="nav-link-note">Every tool in one catalog</span></a></li>
                    <li><a href="/tools/toolSList/tools#formatting"><span class="nav-link-title">Formatting and validation</span><span class="nav-link-note">JSON, .env and Docker files</span></a></li>
                    <li><a href="/tools/toolSList/tools#architecture"><span class="nav-link-title">Architecture and DevOps</span><span class="nav-link-note">Stacks, graphs and pipelines</span></a></li>
                    <li><a href="/tools/toolSList/tools#productivity"><span class="nav-link-title">Coding and productivity</span><span class="nav-link-note">Git, timestamps and diffs</span></a></li>
                    <li><a href="/tools/toolSList/tools#design"><span class="nav-link-title">Design and visualization</span><span class="nav-link-note">Palettes and diagrams</span></a></li>
                  </ul>
                </div>
                <div class="nav-menu-column">
                  <p class="nav-menu-heading" id="menu-tools-extensions-and-directory">Extensions and directory</p>
                  <ul aria-labelledby="menu-tools-extensions-and-directory">
                    <li><a href="/tools/toolSList/tools#chrome-extensions"><span class="nav-link-title">Chrome extensions</span><span class="nav-link-note">Free browser add-ons</span></a></li>
                    <li><a href="/tools/toolSList/tools#directory"><span class="nav-link-title">Developer tools directory</span><span class="nav-link-note">Third-party tools and services</span></a></li>
                    <li><a href="/#other-projects"><span class="nav-link-title">Other projects</span><span class="nav-link-note">Music player and health tracker</span></a></li>
                  </ul>
                </div>
              </div>
            </li>
            <li class="nav-group" data-nav-group="ai-tools">
              <button type="button" class="nav-group-button" aria-expanded="false" aria-controls="menu-ai-tools">AI Tools<svg class="nav-chevron" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg></button>
              <div class="nav-menu" id="menu-ai-tools">
                <div class="nav-menu-column">
                  <p class="nav-menu-heading" id="menu-ai-tools-ai-developer-workspace">AI developer workspace</p>
                  <ul aria-labelledby="menu-ai-tools-ai-developer-workspace">
                    <li><a href="/tools/ai-selector"><span class="nav-link-title">AI Model Selector</span><span class="nav-link-note">Choose a model</span></a></li>
                    <li><a href="/tools/ai-cost-lab"><span class="nav-link-title">AI Cost Lab</span><span class="nav-link-note">Plan what you spend</span></a></li>
                    <li><a href="/tools/ai-dev-radar"><span class="nav-link-title">AI Dev Radar</span><span class="nav-link-note">Decide when to update</span></a></li>
                    <li><a href="/tools/ai-status"><span class="nav-link-title">AI API Status</span><span class="nav-link-note">Check provider incidents</span></a></li>
                  </ul>
                </div>
                <div class="nav-menu-column">
                  <p class="nav-menu-heading" id="menu-ai-tools-build-and-review">Build and review</p>
                  <ul aria-labelledby="menu-ai-tools-build-and-review">
                    <li><a href="/tools/promptPilot"><span class="nav-link-title">PromptPilot</span><span class="nav-link-note">Write structured prompts</span></a></li>
                    <li><a href="/tools/mcp-blueprint-generator/mcp-blueprint-generator"><span class="nav-link-title">MCP Blueprint Generator</span><span class="nav-link-note">Scaffold an MCP server</span></a></li>
                    <li><a href="/tools/aiCodeDiff/the-code-diff-viewer"><span class="nav-link-title">AI Code Diff Viewer</span><span class="nav-link-note">Review generated changes</span></a></li>
                    <li><a href="/tools/ai-hallucination-spotter/ai-hallucination-spotter"><span class="nav-link-title">AI Hallucination Spotter</span><span class="nav-link-note">Find suspicious code</span></a></li>
                  </ul>
                </div>
              </div>
            </li>
            <li class="nav-group" data-nav-group="learn">
              <button type="button" class="nav-group-button" aria-expanded="false" aria-controls="menu-learn">Learn<svg class="nav-chevron" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg></button>
              <div class="nav-menu" id="menu-learn">
                <div class="nav-menu-column">
                  <p class="nav-menu-heading" id="menu-learn-learning-center">Learning Center</p>
                  <ul aria-labelledby="menu-learn-learning-center">
                    <li><a href="/guides"><span class="nav-link-title">Learning Center</span><span class="nav-link-note">All guides, articles and courses</span></a></li>
                    <li><a href="/tutorials"><span class="nav-link-title">Interactive tutorials</span><span class="nav-link-note">RAG, MCP, agents and more</span></a></li>
                    <li><a href="/guides#articles"><span class="nav-link-title">Use case articles</span><span class="nav-link-note">How to use each tool</span></a></li>
                  </ul>
                </div>
                <div class="nav-menu-column">
                  <p class="nav-menu-heading" id="menu-learn-plan-your-learning">Plan your learning</p>
                  <ul aria-labelledby="menu-learn-plan-your-learning">
                    <li><a href="/ai-learning-dashboard"><span class="nav-link-title">AI learning roadmap</span><span class="nav-link-note">Seven stages with progress</span></a></li>
                    <li><a href="/interview-prep"><span class="nav-link-title">Interview preparation</span><span class="nav-link-note">Coding, design and behavior</span></a></li>
                    <li><a href="/book"><span class="nav-link-title">Coding with Robots</span><span class="nav-link-note">Free eBook</span></a></li>
                  </ul>
                </div>
              </div>
            </li>
            <li data-nav-item="dev-news"><a class="nav-direct" href="/dev-news">Dev News</a></li>
            <li data-nav-item="services"><a class="nav-direct" href="/powers-your-business/you-business">Services</a></li>
            <li class="nav-group" data-nav-group="about">
              <button type="button" class="nav-group-button" aria-expanded="false" aria-controls="menu-about">About<svg class="nav-chevron" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg></button>
              <div class="nav-menu" id="menu-about">
                <div class="nav-menu-column">
                  <p class="nav-menu-heading" id="menu-about-lida-software">LiDa Software</p>
                  <ul aria-labelledby="menu-about-lida-software">
                    <li><a href="/about"><span class="nav-link-title">About LiDa Software</span><span class="nav-link-note">Background and naming</span></a></li>
                    <li><a href="/engineering"><span class="nav-link-title">Engineering</span><span class="nav-link-note">How the platform is built</span></a></li>
                    <li><a href="/#contact"><span class="nav-link-title">Contact</span><span class="nav-link-note">Questions and feedback</span></a></li>
                    <li><a href="/privacy"><span class="nav-link-title">Privacy</span><span class="nav-link-note">Analytics and your choices</span></a></li>
                  </ul>
                </div>
              </div>
            </li>
          </ul>

          <div class="nav-actions">
            <a class="nav-action nav-search" href="/#search" aria-label="Search LiDa Software" title="Search">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="M21 21l-4.3-4.3"/></svg>
              <span>Search</span>
            </a>
            <button type="button" class="nav-action nav-save" aria-pressed="false" hidden>
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" aria-hidden="true"><path d="M6 3h12v18l-6-4.5L6 21z"/></svg>
            </button>
            <div class="nav-share">
              <button type="button" class="nav-action nav-share-button" aria-expanded="false" aria-controls="shareMenu" aria-label="Share this page" title="Share this page">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 15V3M7.5 7L12 2.5 16.5 7M5 12v8h14v-8"/></svg>
              </button>
              <div class="nav-share-menu" id="shareMenu">
                <a id="share-facebook" target="_blank" rel="noopener noreferrer"><svg aria-hidden="true" viewBox="0 0 24 24" fill="currentColor"><path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z"/></svg>Facebook</a>
                <a id="share-linkedin" target="_blank" rel="noopener noreferrer"><svg aria-hidden="true" viewBox="0 0 24 24" fill="currentColor"><path d="M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433c-1.144 0-2.063-.926-2.063-2.065 0-1.138.92-2.063 2.063-2.063 1.14 0 2.064.925 2.064 2.063 0 1.139-.925 2.065-2.064 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z"/></svg>LinkedIn</a>
                <a id="share-twitter" target="_blank" rel="noopener noreferrer"><svg aria-hidden="true" viewBox="0 0 24 24" fill="currentColor"><path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z"/></svg>X</a>
                <button type="button" id="share-copy"><svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="9" width="13" height="13" rx="2" ry="2"></rect><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"></path></svg><span class="copy-text">Copy link</span></button>
              </div>
            </div>
            <button type="button" class="nav-action nav-toggle" aria-expanded="false" aria-controls="navLinks" aria-label="Open menu">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M3 6h18M3 12h18M3 18h18"/></svg>
            </button>
          </div>
        </div>
        <div class="nav-status" role="status"></div>
      </nav>
    `;
  }

  revealWhenReady() {
    const stylesheet = this.shadowRoot.querySelector('link[rel="stylesheet"]');
    const reveal = () => this.shadowRoot.querySelector('.nav-header').classList.remove('nav-pending');
    // The load event can fire before the listener exists, so the menu also appears after a delay.
    const fallback = setTimeout(reveal, 700);
    for (const eventName of ['load', 'error']) {
      stylesheet.addEventListener(eventName, () => {
        clearTimeout(fallback);
        reveal();
      }, { once: true });
    }
  }

  setupMenus() {
    const desktop = window.matchMedia(DESKTOP_QUERY);
    const toggle = this.shadowRoot.querySelector('.nav-toggle');
    this.shadowRoot.querySelectorAll('.nav-group').forEach((group) => {
      const button = group.querySelector('.nav-group-button');
      button.addEventListener('click', () => {
        const isOpen = button.getAttribute('aria-expanded') === 'true';
        this.closeDropdowns();
        button.setAttribute('aria-expanded', String(!isOpen));
      });
      group.addEventListener('focusout', (event) => {
        if (desktop.matches && event.relatedTarget && !group.contains(event.relatedTarget)) this.closeDropdowns();
      });
    });

    toggle.addEventListener('click', () => this.toggleMenu(toggle.getAttribute('aria-expanded') !== 'true'));
    this.shadowRoot.querySelectorAll('.nav-links a').forEach((link) => link.addEventListener('click', () => this.closeAll()));
    desktop.addEventListener('change', () => this.closeAll());
    document.addEventListener('click', (event) => {
      if (!event.composedPath().includes(this)) this.closeAll();
    });
    this.shadowRoot.addEventListener('keydown', (event) => {
      if (event.key === 'Escape') this.closeInnermostMenu();
    });
  }

  closeInnermostMenu() {
    const openButton = this.shadowRoot.querySelector('.nav-group-button[aria-expanded="true"], .nav-share-button[aria-expanded="true"]');
    const toggle = this.shadowRoot.querySelector('.nav-toggle');
    if (openButton) {
      this.closeDropdowns();
      openButton.focus();
    } else if (toggle.getAttribute('aria-expanded') === 'true') {
      this.toggleMenu(false);
      toggle.focus();
    }
  }

  closeDropdowns() {
    this.shadowRoot.querySelectorAll('.nav-group-button, .nav-share-button').forEach((button) => button.setAttribute('aria-expanded', 'false'));
  }

  closeAll() {
    this.closeDropdowns();
    this.toggleMenu(false);
  }

  toggleMenu(show) {
    const toggle = this.shadowRoot.querySelector('.nav-toggle');
    this.shadowRoot.querySelector('.nav-links').classList.toggle('active', show);
    toggle.setAttribute('aria-expanded', String(show));
    toggle.setAttribute('aria-label', show ? 'Close menu' : 'Open menu');
    if (!show) this.closeDropdowns();
  }

  setupSearch() {
    this.shadowRoot.querySelector('.nav-search').addEventListener('click', (event) => {
      if (window.location.pathname !== '/') return;
      event.preventDefault();
      this.closeAll();
      document.dispatchEvent(new CustomEvent('lida:open-search'));
    });
  }

  setupShare() {
    const shareButton = this.shadowRoot.querySelector('.nav-share-button');
    shareButton.addEventListener('click', () => {
      const isOpen = shareButton.getAttribute('aria-expanded') === 'true';
      this.closeAll();
      shareButton.setAttribute('aria-expanded', String(!isOpen));
    });

    const url = encodeURIComponent(window.location.href);
    const title = encodeURIComponent(document.title);
    this.shadowRoot.querySelector('#share-facebook').href = `https://www.facebook.com/sharer/sharer.php?u=${url}`;
    this.shadowRoot.querySelector('#share-linkedin').href = `https://www.linkedin.com/sharing/share-offsite/?url=${url}`;
    this.shadowRoot.querySelector('#share-twitter').href = `https://twitter.com/intent/tweet?url=${url}&text=${title}`;

    const copyText = this.shadowRoot.querySelector('.copy-text');
    this.shadowRoot.querySelector('#share-copy').addEventListener('click', async () => {
      try {
        await navigator.clipboard.writeText(window.location.href);
        copyText.textContent = 'Copied';
      } catch (error) {
        console.error('Failed to copy the link', error);
        copyText.textContent = 'Could not copy';
      }
      setTimeout(() => { copyText.textContent = 'Copy link'; }, COPIED_MESSAGE_DURATION);
    });
  }

  setupSaveButton() {
    if (['/', '/index.html'].includes(window.location.pathname)) return;
    const button = this.shadowRoot.querySelector('.nav-save');
    const pageInfo = this.getPageInfo();
    button.hidden = false;
    this.showSavedState(button, this.readSavedItems().some((item) => item.id === pageInfo.id));

    button.addEventListener('click', () => {
      const savedItems = this.readSavedItems();
      const isSaved = savedItems.some((item) => item.id === pageInfo.id);
      const nextItems = isSaved
        ? savedItems.filter((item) => item.id !== pageInfo.id)
        : [...savedItems, { ...pageInfo, savedAt: Date.now() }];
      const status = this.shadowRoot.querySelector('.nav-status');
      try {
        localStorage.setItem(SAVED_ITEMS_KEY, JSON.stringify(nextItems));
        this.showSavedState(button, !isSaved);
        status.textContent = isSaved ? 'Removed from saved items' : 'Saved to your homepage';
      } catch (error) {
        console.error('Failed to update saved items', error);
        status.textContent = 'This page could not be saved';
      }
    });
  }

  readSavedItems() {
    try {
      return JSON.parse(localStorage.getItem(SAVED_ITEMS_KEY) || '[]');
    } catch (error) {
      console.error('Failed to read saved items', error);
      return [];
    }
  }

  showSavedState(button, isSaved) {
    button.setAttribute('aria-pressed', String(isSaved));
    button.setAttribute('aria-label', 'Save this page to your homepage');
    button.title = isSaved ? 'Remove this page from your saved items' : 'Save this page to your homepage';
  }

  getPageInfo() {
    const url = window.location.pathname;
    const id = url.replace(/^\//, '').replace(/\.html$/, '');
    const title = document.title.split('|')[0].trim().replace(/\s*- (?:Free DevOps Tool|LiDa Software)$/, '');
    return { id, title, type: this.getPageType(`/${id}`), url };
  }

  getPageType(path) {
    if (/^\/(?:tools|palette-forge|lida-mix-play)(?:\/|$)/.test(path)) return 'tool';
    if (/^\/tutorials(?:\/|$)/.test(path)) return 'tutorial';
    if (path.startsWith('/usecase-')) return 'article';
    return { '/guides': 'guide', '/interview-prep': 'interview prep', '/engineering': 'engineering', '/dev-news': 'dev-news' }[path] ?? 'page';
  }

  updateActiveState() {
    if (!this.shadowRoot.querySelector('.nav-links')) return;
    const path = window.location.pathname.replace(/(?:\/index)?\.html$/, '');
    const currentLink = [...this.shadowRoot.querySelectorAll('.nav-links a')].find((link) => link.getAttribute('href') === path);
    const groupName = GROUP_BY_ACTIVE_VALUE[this.getAttribute('active')];
    const group = currentLink?.closest('[data-nav-group], [data-nav-item]')
      ?? this.shadowRoot.querySelector(`[data-nav-group="${groupName}"]`);
    this.shadowRoot.querySelectorAll('.nav-links .active').forEach((element) => element.classList.remove('active'));
    this.shadowRoot.querySelectorAll('.nav-links [aria-current]').forEach((element) => element.removeAttribute('aria-current'));
    group?.classList.add('active');
    currentLink?.setAttribute('aria-current', 'page');
  }
}

customElements.define('site-nav-v2', SiteNavV2);
