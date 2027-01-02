import { TOOL_ICONS } from '../ai-dev-radar/tool-icons.js';
import { html } from './dom.js';
import { createApiSourceId } from './cost-engine.js';
import { API_PROVIDERS, findProduct } from './plans.js';

const OFFICIAL_ARTWORK = {
  copilot: TOOL_ICONS['github-copilot'],
  google: { viewBox: '8 12 191 182', paths: ['M175.277 181.636C185.19 189.071 200.06 184.115 186.429 170.484C145.536 130.83 154.211 21.7824 103.404 21.7824C52.598 21.7824 61.2723 130.83 20.3794 170.484C5.50927 185.354 21.6186 189.071 31.532 181.636C69.9465 155.614 67.4682 109.764 103.404 109.764C139.341 109.764 136.862 155.614 175.277 181.636Z'] },
  zed: { viewBox: '0 0 24 24', paths: ['M2.25 1.5a.75.75 0 0 0-.75.75v16.5H0V2.25A2.25 2.25 0 0 1 2.25 0h20.095c1.002 0 1.504 1.212.795 1.92L10.764 14.298h3.486V12.75h1.5v1.922a1.125 1.125 0 0 1-1.125 1.125H9.264l-2.578 2.578h11.689V9h1.5v9.375a1.5 1.5 0 0 1-1.5 1.5H5.185L2.562 22.5H21.75a.75.75 0 0 0 .75-.75V5.25H24v16.5A2.25 2.25 0 0 1 21.75 24H1.655C.653 24 .151 22.788.86 22.08L13.19 9.75H9.75v1.5h-1.5V9.375A1.125 1.125 0 0 1 9.375 8.25h5.314l2.625-2.625H5.625V15h-1.5V5.625a1.5 1.5 0 0 1 1.5-1.5h13.19L21.438 1.5z'] },
};

const API_PREFIX = createApiSourceId('');

export const isApiSource = (sourceId) => sourceId.startsWith(API_PREFIX);

export function findToolColor(sourceId) {
  if (!sourceId?.startsWith(API_PREFIX)) return sourceId ?? '';
  return API_PROVIDERS.find(({ name }) => `${API_PREFIX}${name}` === sourceId)?.productId ?? 'other';
}

export function findSourceName(sourceId) {
  if (!sourceId.startsWith(API_PREFIX)) return findProduct(sourceId).name;
  const provider = sourceId.slice(API_PREFIX.length);
  return provider === 'Other API' ? provider : `${provider} API`;
}

export function sourceMark(sourceId) {
  const tool = findToolColor(sourceId);
  if (sourceId.startsWith(API_PREFIX)) return html`<span class="mark is-api" data-tool="${tool}" aria-hidden="true">{}</span>`;
  const artwork = OFFICIAL_ARTWORK[tool];
  return html`<span class="mark" data-tool="${tool}" aria-hidden="true">${artwork ? html`<svg viewBox="${artwork.viewBox}">${artwork.paths.map((path) => html`<path d="${path}"></path>`)}</svg>` : findProduct(tool).monogram}</span>`;
}
