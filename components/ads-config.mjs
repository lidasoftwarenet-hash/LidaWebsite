export const ADS_ENABLED = false;

// Set only after the dashboard checks in ADSENSE_SETUP.md, including Auto Ads being off.
export const CMP_AND_DASHBOARD_READY = false;
export const PUBLISHER_ID = 'ca-pub-5049565668536571';
export const ADS_ORIGIN = 'https://www.lidasoftware.online';

export const placements = Object.freeze({
  home: { route: '/', enabled: true, slotId: '' },
  'engineering-article': { route: '/engineering', enabled: true, slotId: '' },
  'mcp-guide': { route: '/tutorials/mcp/mcp', enabled: true, slotId: '' },
});

export function eligiblePlacement(name, location) {
  const placement = Object.hasOwn(placements, name) ? placements[name] : null;
  if (location.origin !== ADS_ORIGIN || location.search || location.hash ||
      !placement?.enabled || location.pathname !== placement.route ||
      !/^[0-9]+$/.test(placement.slotId)) return null;

  return placement;
}
