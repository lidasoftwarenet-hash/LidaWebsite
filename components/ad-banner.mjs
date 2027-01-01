import { ADS_ENABLED, CMP_AND_DASHBOARD_READY, PUBLISHER_ID, eligiblePlacements, hasSafeAdReferrer } from './ads-config.mjs';

const SDK_URL = 'https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js';
const SDK_SELECTOR = 'script[src^="' + SDK_URL + '"]';
const LOAD_TIMEOUT = 12000;
let sdkReady;

function loadSdk() {
  sdkReady ??= new Promise((resolve, reject) => {
    if (document.querySelector(SDK_SELECTOR) || window.adsbygoogle) {
      reject(new Error('Another AdSense loader is present'));
      return;
    }

    const script = document.createElement('script');
    const timeout = setTimeout(fail, LOAD_TIMEOUT);
    function fail() {
      clearTimeout(timeout);
      script.remove();
      reject(new Error('AdSense SDK unavailable'));
    }

    script.async = true;
    script.crossOrigin = 'anonymous';
    // Google messaging requires the site origin in the referrer. Omit paths and queries.
    script.referrerPolicy = 'strict-origin';
    script.src = SDK_URL + '?client=' + PUBLISHER_ID;
    script.addEventListener('error', fail, { once: true });
    script.addEventListener('load', () => {
      clearTimeout(timeout);
      resolve();
    }, { once: true });
    document.head.append(script);
  });
  return sdkReady;
}

export class AdBanner {
  constructor(anchor, placement) {
    this.anchor = anchor;
    this.placement = placement;
  }

  request() {
    const width = this.anchor.parentElement?.clientWidth ?? 0;
    if (this.requested || width < 250) return;

    this.requested = true;
    const banner = this.element = document.createElement('aside');
    banner.className = 'lida-ad-banner';
    banner.dataset.lidaAdPlacement = this.placement.id;
    banner.setAttribute('aria-label', 'Advertisement');

    const label = document.createElement('span');
    label.className = 'lida-ad-label';
    label.textContent = 'Advertisement';
    label.hidden = true;

    const unit = document.createElement('ins');
    unit.className = 'adsbygoogle';
    unit.style.display = 'block';
    unit.dataset.adClient = PUBLISHER_ID;
    unit.dataset.adSlot = this.placement.slotId;
    unit.dataset.adFormat = 'auto';
    unit.dataset.fullWidthResponsive = 'false';

    const remove = () => this.remove();
    const timeout = setTimeout(remove, LOAD_TIMEOUT);
    const observer = new MutationObserver(() => {
      const status = unit.dataset.adStatus;
      if (status === 'filled') {
        clearTimeout(timeout);
        observer.disconnect();
        label.hidden = false;
      } else if (status === 'unfilled' || status === 'unfill-optimized') {
        remove();
      }
    });
    this.cleanup = () => {
      clearTimeout(timeout);
      observer.disconnect();
    };
    observer.observe(unit, { attributes: true, attributeFilter: ['data-ad-status'] });

    banner.append(label, unit);
    this.anchor.before(banner);
    try {
      (window.adsbygoogle ??= []).push({});
    } catch {
      remove();
    }
  }

  remove() {
    this.cleanup?.();
    this.element?.remove();
  }
}

function resolveAnchor({ before, heading }) {
  const candidates = heading
    ? [...document.querySelectorAll('h2, h3')].filter(node => node.textContent.trim() === before)
    : [...document.querySelectorAll(before)];
  const [anchor] = candidates;
  if (candidates.length !== 1 || anchor.closest('form, nav, aside, dialog, [contenteditable]')) return null;
  return anchor;
}

async function init() {
  if (!ADS_ENABLED || !CMP_AND_DASHBOARD_READY || window.top !== window.self ||
      typeof IntersectionObserver !== 'function' || !hasSafeAdReferrer(document.referrer) ||
      !document.querySelector('[data-ad-privacy-choices]')) return;

  const url = window.location.href;
  const banners = eligiblePlacements(location).map(placement => {
    const anchor = resolveAnchor(placement);
    return anchor && new AdBanner(anchor, placement);
  }).filter(Boolean);
  if (!banners.length || new Set(banners.map(banner => banner.anchor)).size !== banners.length) return;
  const { connectGoogleCmp } = await import('./ads-consent.mjs');
  if (window.location.href !== url) return;

  let stopped = false;
  let permitted = false;
  const visibleAnchors = new Set();
  const observer = new IntersectionObserver(entries => {
    for (const { target, isIntersecting } of entries) {
      if (isIntersecting) visibleAnchors.add(target);
      else visibleAnchors.delete(target);
    }
    tryRequests();
  }, { rootMargin: '320px 0px' });

  function tryRequests() {
    if (stopped || !permitted || window.location.href !== url) return;
    for (const banner of banners) {
      if (banner.anchor.isConnected && visibleAnchors.has(banner.anchor)) {
        banner.request();
        if (banner.requested) observer.unobserve(banner.anchor);
      }
    }
  }

  const disconnectChoices = connectGoogleCmp(allowed => {
    permitted = allowed;
    if (allowed) tryRequests();
    else banners.forEach(banner => banner.remove());
  });

  function stop() {
    if (stopped) return;
    stopped = true;
    observer.disconnect();
    banners.forEach(banner => banner.remove());
    disconnectChoices();
  }

  const stopAfterRouteChange = () => {
    if (window.location.href !== url) stop();
  };
  const events = { once: true };
  window.addEventListener('popstate', stopAfterRouteChange);
  window.addEventListener('hashchange', stopAfterRouteChange);
  window.navigation?.addEventListener('navigate', event => {
    if (event.destination.url !== url) stop();
  });
  window.addEventListener('lida:routechange', stopAfterRouteChange);
  window.addEventListener('pagehide', stop, events);

  try {
    const cssReady = new Promise((resolve, reject) => {
      const stylesheet = document.createElement('link');
      stylesheet.rel = 'stylesheet';
      stylesheet.href = '/components/ad-banner.css';
      stylesheet.addEventListener('load', resolve, events);
      stylesheet.addEventListener('error', reject, events);
      document.head.append(stylesheet);
    });
    // Google's documented tag initializes Privacy & messaging. No unit exists during bootstrap.
    await Promise.all([loadSdk(), cssReady]);
    if (!stopped) banners.forEach(banner => observer.observe(banner.anchor));
  } catch {
    stop();
  }
}

void init().catch(() => {});
