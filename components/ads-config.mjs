export const ADS_ENABLED = false;

// Set only after the dashboard checks in ADSENSE_SETUP.md, including Auto Ads being off.
export const CMP_AND_DASHBOARD_READY = false;
export const PUBLISHER_ID = 'ca-pub-5049565668536571';
export const ADS_ORIGIN = 'https://www.lidasoftware.online';

export const categorySlotIds = Object.freeze({
  LIDA_HOME: '1503215827',
  LIDA_ARTICLES: '3732337075',
  LIDA_TUTORIALS: '4650812862',
  LIDA_DEV_TOOLS: '8294398614',
  LIDA_DASHBOARDS: '3550794669',
  LIDA_WEB_APPS: '9687517127',
});

const sitePage = (file, category, ...anchors) => ({
  file,
  category,
  enabled: true,
  placements: anchors.map(([id, before, heading = false]) => ({
    id, before, heading, enabled: true, slotId: '',
  })),
});

const article = (file, ...anchors) => sitePage(file, 'LIDA_ARTICLES',
  ...anchors.map(([id, text]) => [id, text, true]));

export const adPages = Object.freeze({
  '/': sitePage('index.html', 'LIDA_HOME', ['home-before-about', '#about']),
  '/engineering': sitePage('engineering.html', 'LIDA_ARTICLES', ['engineering-before-ai', '#engineering-ai']),
  '/tutorials/mcp/mcp': sitePage('tutorials/mcp/mcp.html', 'LIDA_TUTORIALS',
    ['mcp-before-security', '#security'], ['mcp-before-faq', '#faq']),
  '/tutorials/agent/agent': sitePage('tutorials/agent/agent.html', 'LIDA_TUTORIALS', ['agents-before-faq', '#faq']),
  '/tutorials/rag': sitePage('tutorials/rag/index.html', 'LIDA_TUTORIALS',
    ['rag-before-settings', '#settings'], ['rag-before-glossary', '#glossary']),
  '/tools/ai-status': sitePage('tools/ai-status/index.html', 'LIDA_DASHBOARDS',
    ['status-before-freshness', 'How fresh is the data?', true]),
  '/tools/ai-dev-radar': sitePage('tools/ai-dev-radar/index.html', 'LIDA_DASHBOARDS',
    ['radar-before-version-health', 'How is version health decided?', true]),
  '/tools/toolSList/tools': sitePage('tools/toolSList/tools.html', 'LIDA_DEV_TOOLS',
    ['catalog-before-lida-tools', 'Free tools built by LiDa Software', true]),
  '/tools/architecture-compatibility-tool/architecture-compatibility':
    sitePage('tools/architecture-compatibility-tool/architecture-compatibility.html', 'LIDA_DEV_TOOLS',
      ['architecture-before-example', 'Example', true]),
  '/lida-mix-play': sitePage('lida-mix-play/index.html', 'LIDA_WEB_APPS',
    ['mix-before-lifestyle', '#lifestyle']),
  '/api-Monitor': sitePage('api-Monitor.html', 'LIDA_ARTICLES',
    ['api-monitor-before-comparison', '.section.comparison']),
  '/dummy-generate': sitePage('dummy-generate.html', 'LIDA_ARTICLES',
    ['dummy-before-detection', 'Smart Field Detection', true]),
  '/local-storage': sitePage('local-storage.html', 'LIDA_ARTICLES',
    ['storage-before-platforms', '.section.tech-stack']),
  '/usecase-ai-code-diff': article('usecase-ai-code-diff.html', ['diff-before-uses', 'Use Cases']),
  '/usecase-ai-cost-lab': article('usecase-ai-cost-lab.html',
    ['cost-article-before-limits', 'What the numbers cannot tell you']),
  '/usecase-ai-dev-radar': article('usecase-ai-dev-radar.html',
    ['radar-article-before-limits', 'What the data cannot tell you']),
  '/usecase-ai-hallucination-spotter': article('usecase-ai-hallucination-spotter.html',
    ['spotter-before-js-example', 'Real Example: JavaScript Hallucination']),
  '/usecase-ai-model-selector': article('usecase-ai-model-selector.html', ['model-before-estimate', 'How the Estimate Works']),
  '/usecase-ai-status': article('usecase-ai-status.html', ['status-article-before-transparency', 'Data & Transparency']),
  '/usecase-architecture-compatibility': article('usecase-architecture-compatibility.html',
    ['architecture-article-before-use-cases', 'Perfect For']),
  '/usecase-dockerfile-compose-validator': article('usecase-dockerfile-compose-validator.html',
    ['docker-before-findings', 'Example: Reading the Findings']),
  '/usecase-env-validator': article('usecase-env-validator.html', ['env-before-use-cases', 'When to Use This Tool']),
  '/usecase-git-cheat': article('usecase-git-cheat.html', ['git-before-features', 'Key Features']),
  '/usecase-json-to-protobuf': article('usecase-json-to-protobuf.html',
    ['proto-before-features', 'Key Features'], ['proto-before-best-practices', 'Best Practices']),
  '/usecase-json-to-zod-converter': article('usecase-json-to-zod-converter.html', ['zod-before-versions', 'Zod 3 or Zod 4?']),
  '/usecase-lida-mix-play': article('usecase-lida-mix-play.html', ['mix-article-before-workflow', 'How It Works']),
  '/usecase-mcp-blueprint-generator': article('usecase-mcp-blueprint-generator.html', ['blueprint-before-example', 'Real Impact: From Chaos to Order']),
  '/usecase-proptPilot': article('usecase-proptPilot.html', ['prompts-before-workflow', 'How PromptPilot Works']),
  '/usecase-system-graph-app': article('usecase-system-graph-app.html', ['graph-before-schema', 'JSON Schema Example']),
  '/usecase-vector-sandbox': article('usecase-vector-sandbox.html', ['vector-before-use-cases', 'Why Similarity Scores Matter in Practice']),
  '/usecase-virtual-team-kit': article('usecase-virtual-team-kit.html', ['team-before-use-cases', 'Real-World Use Cases']),
});

export function configuredPlacements(page) {
  if (!page?.enabled) return [];
  return page.placements.flatMap(placement => {
    const slotId = placement.slotId || categorySlotIds[page.category];
    return placement.enabled && typeof slotId === 'string' && /^[0-9]+$/.test(slotId)
      ? [{ ...placement, slotId }]
      : [];
  });
}

export function eligiblePlacements(location) {
  const route = location.pathname;
  if (location.href !== ADS_ORIGIN + route || !Object.hasOwn(adPages, route)) return [];
  return configuredPlacements(adPages[route]);
}

const publicGuideIndexes = ['/about', '/guides', '/tutorials'];

export function hasSafeAdReferrer(referrer) {
  if (!referrer) return true;
  let url;
  try {
    url = new URL(referrer);
  } catch {
    return false;
  }
  if (url.protocol !== 'https:' || url.username || url.password ||
      url.href !== url.origin + url.pathname) return false;

  const isSiteHost = /^(?:www\.)?lidasoftware\.online$/i.test(url.hostname);
  if (!isSiteHost) return url.pathname === '/';
  return Object.hasOwn(adPages, url.pathname) || publicGuideIndexes.includes(url.pathname);
}
