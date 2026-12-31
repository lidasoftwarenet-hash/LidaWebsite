import { ADS_ENABLED, CMP_AND_DASHBOARD_READY, PUBLISHER_ID, eligiblePlacement } from './ads-config.mjs';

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
  constructor(marker, slotId) {
    this.marker = marker;
    this.slotId = slotId;
  }

  request() {
    const width = this.marker.parentElement?.clientWidth ?? 0;
    if (this.requested || width < 250) return;

    this.requested = true;
    const banner = this.element = document.createElement('aside');
    banner.className = 'lida-ad-banner';
    banner.setAttribute('aria-label', 'Advertisement');

    const label = document.createElement('span');
    label.className = 'lida-ad-label';
    label.textContent = 'Advertisement';
    label.hidden = true;

    const unit = document.createElement('ins');
    unit.className = 'adsbygoogle';
    unit.style.display = 'block';
    unit.dataset.adClient = PUBLISHER_ID;
    unit.dataset.adSlot = this.slotId;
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
    this.marker.after(banner);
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

async function init() {
  if (!ADS_ENABLED || !CMP_AND_DASHBOARD_READY || window.top !== window.self ||
      typeof IntersectionObserver !== 'function') return;

  const markers = document.querySelectorAll('template[data-ad-placement]');
  if (markers.length !== 1 || !document.querySelector('[data-ad-privacy-choices]')) return;

  const marker = markers[0];
  const route = location.pathname;
  const placement = eligiblePlacement(marker.dataset.adPlacement, location);
  const anchor = marker.previousElementSibling;
  if (!placement || !anchor) return;

  const { connectGoogleCmp } = await import('./ads-consent.mjs');
  if (!eligiblePlacement(marker.dataset.adPlacement, location)) return;

  let stopped = false;
  let permitted = false;
  let nearViewport = false;

  const banner = new AdBanner(marker, placement.slotId);
  const tryRequest = () => {
    if (!stopped && permitted && nearViewport && marker.isConnected &&
        eligiblePlacement(marker.dataset.adPlacement, location)) banner.request();
  };
  const observer = new IntersectionObserver(entries => {
    nearViewport = entries.some(entry => entry.isIntersecting);
    tryRequest();
  }, { rootMargin: '320px 0px' });

  const disconnectChoices = connectGoogleCmp(allowed => {
    permitted = allowed;
    if (allowed) tryRequest();
    else banner.remove();
  });

  function stop() {
    stopped = true;
    observer.disconnect();
    banner.remove();
    disconnectChoices();
  }

  const stopAfterRouteChange = () => {
    if (location.pathname !== route || location.search) stop();
  };
  window.addEventListener('popstate', stopAfterRouteChange);
  window.navigation?.addEventListener('navigatesuccess', stopAfterRouteChange);
  window.addEventListener('lida:routechange', stopAfterRouteChange);
  window.addEventListener('pagehide', stop, { once: true });

  try {
    const stylesheet = document.createElement('link');
    stylesheet.rel = 'stylesheet';
    stylesheet.href = '/components/ad-banner.css';
    document.head.append(stylesheet);
    // Google's documented tag initializes Privacy & messaging. No unit exists during bootstrap.
    await loadSdk();
    if (!stopped) observer.observe(anchor);
  } catch {
    stop();
  }
}

void init().catch(() => {});
