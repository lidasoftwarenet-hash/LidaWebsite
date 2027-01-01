import { createServer } from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import { extname, relative, resolve, sep } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { isPublicPath } from './public-files.mjs';

const repositoryRoot = resolve(fileURLToPath(new URL('..', import.meta.url)));
const fixture = JSON.parse(await readFile(resolve(repositoryRoot, 'tests/fixtures/ai-dev-radar.json'), 'utf8'));
const API_PREFIX = '/api/ai-dev-radar';
const DEFAULT_PORT = 5500;
const STATES = new Set(['normal', 'stale', 'partial', 'unavailable']);
const CONTENT_TYPES = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8', '.json': 'application/json; charset=utf-8', '.svg': 'image/svg+xml',
  '.png': 'image/png', '.ico': 'image/x-icon', '.jpg': 'image/jpeg', '.webp': 'image/webp',
};
const ERROR_STATUS = { INVALID_REQUEST: 400, TOOL_NOT_FOUND: 404, VERSION_NOT_FOUND: 404, COMPARISON_NOT_SUPPORTED: 422, RADAR_UNAVAILABLE: 503 };
const ISO_DATE = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/;

class ApiError extends Error {
  constructor(code, message) {
    super(message);
    this.code = code;
  }
}

function shiftDates(value, offset) {
  if (typeof value === 'string' && ISO_DATE.test(value)) return new Date(Date.parse(value) + offset).toISOString();
  if (Array.isArray(value)) return value.map((item) => shiftDates(item, offset));
  if (value && typeof value === 'object') {
    return Object.fromEntries(Object.entries(value).map(([key, item]) => [key, shiftDates(item, offset)]));
  }
  return value;
}

function createPage(items, parameters) {
  const limit = Number(parameters.get('limit') ?? 30);
  const offset = parameters.has('cursor') ? Number(Buffer.from(parameters.get('cursor'), 'base64url').toString()) : 0;
  if (!Number.isInteger(limit) || limit < 1 || limit > 100 || !Number.isInteger(offset)) {
    throw new ApiError('INVALID_REQUEST', 'Invalid parameters.');
  }
  const end = offset + limit;
  return { items: items.slice(offset, end), nextCursor: end < items.length ? Buffer.from(String(end)).toString('base64url') : null };
}

const newestFirst = (field) => (first, second) => Date.parse(second[field]) - Date.parse(first[field]);

export function respondFromFixture(path, parameters, { state = 'normal', now = Date.now() } = {}) {
  if (state === 'unavailable') throw new ApiError('RADAR_UNAVAILABLE', 'AI Dev Radar is not available.');
  const data = shiftDates(fixture, now - Date.parse(fixture.recordedAt));
  const includesPrereleases = parameters.get('includePrerelease') === 'true';
  const isVisible = ({ isPrerelease }) => includesPrereleases || !isPrerelease;

  if (path === '/overview') {
    for (const source of data.overview.tools.flatMap(({ sources }) => sources)) {
      source.isStale = state === 'stale';
      if (state === 'stale') source.lastSuccessAt = new Date(now - 2 * 86_400_000).toISOString();
    }
    return data.overview;
  }
  const findTool = (id) => {
    const tool = data.overview.tools.find((candidate) => candidate.id === id);
    if (!tool) throw new ApiError('TOOL_NOT_FOUND', 'The requested tool is not known.');
    return tool;
  };
  if (path === '/timeline') {
    const toolId = parameters.get('tool');
    const tools = toolId ? [findTool(toolId)] : data.overview.tools;
    const releases = tools.flatMap(({ id }) => data.releases[id].filter(isVisible).map((release) => ({
      type: 'release', toolId: id, occurredAt: release.publishedAt, endedAt: null, version: release.version,
      isPrerelease: release.isPrerelease, status: null, title: release.title, sourceUrl: release.sourceUrl,
    })));
    const statuses = data.serviceStatuses.filter((entry) => tools.some(({ id }) => id === entry.toolId));
    const type = parameters.get('type');
    return createPage([...releases, ...statuses].filter((entry) => !type || entry.type === type).sort(newestFirst('occurredAt')), parameters);
  }

  const [, toolId, resource] = /^\/tools\/([a-z0-9-]+)\/(releases|issues|compare)$/.exec(path) ?? [];
  if (!toolId) return null;
  const tool = findTool(toolId);
  if (resource === 'releases') return createPage(data.releases[toolId].filter(isVisible), parameters);
  if (resource === 'issues') {
    if (state === 'partial') throw new ApiError('RADAR_UNAVAILABLE', 'AI Dev Radar is not available.');
    const filters = { kind: 'kind', evidenceLevel: 'evidenceLevel', version: 'affectedVersion', state: 'state' };
    const issues = data.issues[toolId].filter((issue) => Object.entries(filters)
      .every(([name, field]) => !parameters.has(name) || issue[field] === parameters.get(name)));
    return { ...createPage(issues, parameters), coverage: tool.coverage.issues };
  }
  return compareReleases(data, tool, parameters);
}

function compareReleases(data, tool, parameters) {
  if (tool.coverage.releases !== 'versioned') throw new ApiError('COMPARISON_NOT_SUPPORTED', 'This tool does not publish versions that can be compared.');
  const [from, to] = ['from', 'to'].map((name) => data.releases[tool.id].find(({ version }) => version === parameters.get(name)));
  if (!from || !to) throw new ApiError('VERSION_NOT_FOUND', 'A requested version is not known.');
  if (from.publishedAt >= to.publishedAt) throw new ApiError('INVALID_REQUEST', 'The "from" version must be older than the "to" version.');
  const between = data.releases[tool.id].filter(({ version, publishedAt }) => version && publishedAt > from.publishedAt && publishedAt <= to.publishedAt);
  const versions = new Set(between.map(({ version }) => version));
  return {
    from, to, newerStableReleases: between.filter(({ isPrerelease }) => !isPrerelease).slice(0, 100),
    referencedFixes: tool.coverage.issues === 'public_tracker'
      ? data.issues[tool.id].filter(({ fixedInVersion }) => versions.has(fixedInVersion)).slice(0, 100) : null,
  };
}

async function respondFromBackend(backend, url) {
  const response = await fetch(new URL(url.pathname + url.search, backend), { signal: AbortSignal.timeout(20_000) });
  return { status: response.status, body: await response.text() };
}

function respondWithApi(url, state) {
  try {
    const body = respondFromFixture(url.pathname.slice(API_PREFIX.length), url.searchParams, { state });
    return body === null ? { status: 404, body: '{}' } : { status: 200, body: JSON.stringify(body) };
  } catch (error) {
    if (!(error instanceof ApiError)) throw error;
    const statusCode = ERROR_STATUS[error.code];
    return { status: statusCode, body: JSON.stringify({ statusCode, code: error.code, message: error.message }) };
  }
}

async function findPublicFile(pathname) {
  const path = resolve(repositoryRoot, `.${decodeURIComponent(pathname)}`);
  const relativePath = relative(repositoryRoot, path).split(sep).join('/');
  if (relativePath.startsWith('..') || (relativePath && !isPublicPath(relativePath))) return null;
  for (const candidate of [path, `${path}.html`, resolve(path, 'index.html')]) {
    const details = await stat(candidate).catch(() => null);
    if (details?.isFile()) return candidate;
  }
  return null;
}

export function createLocalServer({ state = 'normal', backend = null } = {}) {
  return createServer(async (request, response) => {
    try {
      const url = new URL(request.url, 'http://localhost');
      if (url.pathname.startsWith(`${API_PREFIX}/`)) {
        const { status, body } = backend ? await respondFromBackend(backend, url) : respondWithApi(url, state);
        response.writeHead(status, { 'Content-Type': CONTENT_TYPES['.json'], 'Cache-Control': 'no-store' }).end(body);
        return;
      }
      const file = await findPublicFile(url.pathname);
      if (!file) {
        response.writeHead(404, { 'Content-Type': 'text/plain' }).end('Not found');
        return;
      }
      response.writeHead(200, { 'Content-Type': CONTENT_TYPES[extname(file)] ?? 'application/octet-stream', 'Cache-Control': 'no-store' })
        .end(await readFile(file));
    } catch (error) {
      console.error(`Request failed: ${error.message}`);
      response.writeHead(502, { 'Content-Type': CONTENT_TYPES['.json'] }).end('{}');
    }
  });
}

function readOption(name) {
  return process.argv.find((argument) => argument.startsWith(`--${name}=`))?.slice(name.length + 3);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const state = readOption('state') ?? 'normal';
  const port = Number(readOption('port') ?? DEFAULT_PORT);
  const backend = readOption('backend') ?? null;
  if (!STATES.has(state)) throw new Error(`Unknown state. Use one of: ${[...STATES].join(', ')}.`);
  createLocalServer({ state, backend }).listen(port, '127.0.0.1', () => {
    console.log(`AI Dev Radar: http://127.0.0.1:${port}/tools/ai-dev-radar`);
    console.log(backend ? `Data: ${backend}` : `Data: recorded sample (${state})`);
  });
}
