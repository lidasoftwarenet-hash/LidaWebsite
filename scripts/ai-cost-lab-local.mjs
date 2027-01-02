import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const repositoryRoot = fileURLToPath(new URL('..', import.meta.url));
const DEFAULT_PORT = 5600;
const APPLICATION_PATH = '/tools/ai-cost-lab';
const SHARED_FILES = new Set(['/tools/ai-selector/data.js', '/tools/ai-selector/engine.js', '/tools/ai-dev-radar/tool-icons.js', '/favicon.ico']);
const APPLICATION_FILE = /^\/tools\/ai-cost-lab\/(fonts\/)?[a-z-]+\.(js|css|woff2)$/;
const CONTENT_TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.woff2': 'font/woff2', '.ico': 'image/x-icon' };

function findServedPath(pathname) {
  if (pathname === APPLICATION_PATH || pathname === `${APPLICATION_PATH}/`) return `${APPLICATION_PATH}/index.html`;
  return SHARED_FILES.has(pathname) || APPLICATION_FILE.test(pathname) ? pathname : null;
}

export function createLocalServer() {
  return createServer(async (request, response) => {
    const { pathname } = new URL(request.url, 'http://localhost');
    if (pathname === '/') {
      response.writeHead(302, { Location: APPLICATION_PATH }).end();
      return;
    }
    const servedPath = findServedPath(pathname);
    if (!servedPath) {
      response.writeHead(404, { 'Content-Type': 'text/plain' }).end('Not found');
      return;
    }
    try {
      const content = await readFile(resolve(repositoryRoot, `.${servedPath}`));
      response.writeHead(200, { 'Content-Type': CONTENT_TYPES[extname(servedPath)], 'Cache-Control': 'no-store' }).end(content);
    } catch (error) {
      console.error(`Could not read ${servedPath}: ${error.message}`);
      response.writeHead(404, { 'Content-Type': 'text/plain' }).end('Not found');
    }
  });
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const port = Number(process.argv.find((argument) => argument.startsWith('--port='))?.slice('--port='.length) ?? DEFAULT_PORT);
  createLocalServer().listen(port, '127.0.0.1', () => console.log(`LiDa AI Cost Lab: http://127.0.0.1:${port}${APPLICATION_PATH}`));
}
