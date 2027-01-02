/**
 * site-footer-v2.js
 * Global footer Web Component — LiDa Software
 *
 * Uses LIGHT DOM (no Shadow DOM) so the external CSS loads cleanly via
 * a <link> in the document <head> (or injected once by this script).
 * This mirrors how the site-nav.js (v1) works and avoids the FOUC
 * risk that Shadow DOM + dynamic stylesheet loading can introduce.
 *
 * Usage:
 *   <site-footer-v2></site-footer-v2>
 *
 * The component self-injects the stylesheet link (<link>) into <head>
 * the first time it is connected to the DOM, so consuming pages only
 * need the single <script> tag — no manual <link> required.
 */

(function () {
  'use strict';

  /* ── Inject the stylesheet once into <head> ── */
  function ensureStylesheet() {
    const HREF = '/components/site-footer-v2.css';
    if (!document.querySelector(`link[href="${HREF}"]`)) {
      const link = document.createElement('link');
      link.rel = 'stylesheet';
      link.href = HREF;
      document.head.appendChild(link);
    }
  }

  /* ── SVG icons ── */
  const ICONS = {
    linkedin: `<svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433c-1.144 0-2.063-.926-2.063-2.065 0-1.138.92-2.063 2.063-2.063 1.14 0 2.064.925 2.064 2.063 0 1.139-.925 2.065-2.064 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z"/>
    </svg>`,

    facebook: `<svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z"/>
    </svg>`,

    whatsapp: `<svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893A11.821 11.821 0 0020.893 3.488"/>
    </svg>`,

    lock: `<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
      <rect width="18" height="11" x="3" y="11" rx="2" ry="2" />
      <path d="M7 11V7a5 5 0 0 1 10 0v4" />
    </svg>`,
  };

  /* ── Component definition ── */
  class SiteFooterV2 extends HTMLElement {

    connectedCallback() {
      ensureStylesheet();
      this._render();
      this._bindWhatsApp();
    }

    _render() {
      const year = new Date().getFullYear();

      this.innerHTML = `
<footer class="sf2-footer" role="contentinfo" aria-label="Site footer">

  <!-- Main grid -->
  <div class="sf2-main">

    <!-- 1. Brand area -->
    <div class="sf2-brand">
      <a href="/" class="sf2-logo-link" aria-label="LiDa Software home">
        <div class="sf2-logo-icon">
          <img src="/logo-96.png" alt="" width="24" height="24" loading="lazy">
        </div>
        <span class="sf2-logo-name">LiDa Software</span>
      </a>

      <p class="sf2-brand-desc">
        Free developer tools, AI utilities and engineering guides, built by one independent developer.
      </p>

      <!-- Social links -->
      <nav class="sf2-socials" aria-label="Social media links">
        <a href="https://www.linkedin.com/in/hen-faibish-0469931b0/"
           class="sf2-social-link"
           target="_blank"
           rel="noopener noreferrer"
           aria-label="LinkedIn profile">
          ${ICONS.linkedin}
        </a>
        <a href="https://www.facebook.com/profile.php?id=61581626213032"
           class="sf2-social-link"
           target="_blank"
           rel="noopener noreferrer"
           aria-label="Facebook page">
          ${ICONS.facebook}
        </a>
        <a href="#"
           class="sf2-social-link sf2-whatsapp sf2-whatsapp-btn"
           aria-label="Contact on WhatsApp">
          ${ICONS.whatsapp}
        </a>
      </nav>
    </div>

    <nav aria-labelledby="sf2-developer-tools">
      <h2 class="sf2-col-heading" id="sf2-developer-tools">Developer tools</h2>
      <ul class="sf2-link-list">
        <li><a href="/tools/toolSList/tools">All LiDa tools</a></li>
        <li><a href="/tools/jsonBeautifier/json-beautifier">JSON Beautifier</a></li>
        <li><a href="/tools/envValidator">Environment Validator</a></li>
        <li><a href="/tools/docker-lens">DockerLens</a></li>
        <li><a href="/tools/gitCheat/git-cheat">Git Cheat Sheet</a></li>
        <li><a href="/palette-forge">PaletteForge</a></li>
        <li><a href="/tools/toolSList/tools#chrome-extensions">Chrome extensions</a></li>
        <li><a href="/tools/toolSList/tools#directory">Third-party tools directory</a></li>
      </ul>
    </nav>

    <nav aria-labelledby="sf2-ai-tools">
      <h2 class="sf2-col-heading" id="sf2-ai-tools">AI tools</h2>
      <ul class="sf2-link-list">
        <li><a href="/tools/ai-selector">AI Model Selector</a></li>
        <li><a href="/tools/ai-cost-lab">AI Cost Lab</a></li>
        <li><a href="/tools/ai-dev-radar">AI Dev Radar</a></li>
        <li><a href="/tools/ai-status">AI API Status</a></li>
        <li><a href="/tools/promptPilot">PromptPilot</a></li>
        <li><a href="/tools/mcp-blueprint-generator/mcp-blueprint-generator">MCP Blueprint Generator</a></li>
        <li><a href="/tools/aiCodeDiff/the-code-diff-viewer">AI Code Diff Viewer</a></li>
        <li><a href="/tools/ai-hallucination-spotter/ai-hallucination-spotter">AI Hallucination Spotter</a></li>
      </ul>
    </nav>

    <nav aria-labelledby="sf2-learning">
      <h2 class="sf2-col-heading" id="sf2-learning">Learning</h2>
      <ul class="sf2-link-list">
        <li><a href="/guides">Learning Center</a></li>
        <li><a href="/tutorials">Interactive tutorials</a></li>
        <li><a href="/guides#articles">Use case articles</a></li>
        <li><a href="/ai-learning-dashboard">AI learning roadmap</a></li>
        <li><a href="/interview-prep">Interview preparation</a></li>
        <li><a href="/book">Free eBook</a></li>
        <li><a href="/dev-news">Dev News</a></li>
      </ul>
    </nav>

    <div class="sf2-stack">
      <nav aria-labelledby="sf2-company">
        <h2 class="sf2-col-heading" id="sf2-company">Company</h2>
        <ul class="sf2-link-list">
          <li><a href="/about">About LiDa Software</a></li>
          <li><a href="/engineering">Engineering</a></li>
          <li><a href="/powers-your-business/you-business">Services</a></li>
          <li><a href="/#contact">Contact</a></li>
          <li><a href="mailto:bandel79@gmail.com">Email us</a></li>
        </ul>
      </nav>

      <nav aria-labelledby="sf2-other-projects">
        <h2 class="sf2-col-heading" id="sf2-other-projects">Other projects</h2>
        <ul class="sf2-link-list">
          <li><a href="/lida-mix-play">LidaMixPlay</a></li>
          <li><a href="/benzo-tracker">Benzodiazepines Tracker</a></li>
          <li><a href="/virtual-team-kit">Virtual Team Kit</a></li>
        </ul>
      </nav>
    </div>

  </div><!-- /.sf2-main -->

  <!-- Bottom band -->
  <div class="sf2-bottom-band">
    <ul class="sf2-legal">
      <li><a href="/privacy">Privacy Policy</a></li>
      <li><a href="/ai-policy">AI Usage Policy</a></li>
    </ul>
    <span class="sf2-open-source-badge">&#10084;&#65039; Inspired by the open-source community</span>
    <p class="sf2-philosophy-text">I build tools the same way I write code: small, boring, and useful.</p>
    <p class="sf2-copyright">&copy; ${year} <strong>LiDa Software</strong>. All rights reserved.</p>
    <p class="sf2-disclaimer">LiDa Software is an independent developer platform by Hen Faibish, named after his children Lia &amp; Daniel<a href="/verify" style="color: inherit; text-decoration: none; font-size: 26px; font-weight: 700; display: inline-block; line-height: 1; vertical-align: baseline;">.</a></p>
    <a href="/parents" class="sf2-parents-link" aria-label="Parents secure access">
      ${ICONS.lock}
      <span>Parents</span>
    </a>
  </div>

</footer>
      `.trim();
    }

    _bindWhatsApp() {
      const btn = this.querySelector('.sf2-whatsapp-btn');
      if (!btn) return;
      btn.addEventListener('click', (e) => {
        e.preventDefault();
        if (typeof window.openWhatsAppPopup === 'function') {
          window.openWhatsAppPopup();
        } else {
          // Fallback: direct WhatsApp link
          window.open(
            'https://wa.me/40753358749?text=Hi%20Hen%2C%20I%27d%20like%20to%20get%20in%20touch.',
            '_blank',
            'noopener,noreferrer'
          );
        }
      });
    }
  }

  customElements.define('site-footer-v2', SiteFooterV2);
}());
