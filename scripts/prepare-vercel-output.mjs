import { cp, mkdir, readdir, rm } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const scriptDirectory = dirname(fileURLToPath(import.meta.url));
const repositoryRoot = resolve(scriptDirectory, '..');
const outputRoot = resolve(repositoryRoot, '.vercel-output');
const academyBuild = resolve(repositoryRoot, 'it-academy', 'dist');

const excludedRootEntries = new Set([
  '.git',
  '.gitignore',
  '.idea',
  '.vercel',
  '.vercel-output',
  '.vscode',
  'api',
  'it-academy',
  'node_modules',
  'package-lock.json',
  'package.json',
  'proxy.js',
  'server',
  'scripts',
  'tests',
  'vercel.json',
]);

await rm(outputRoot, { recursive: true, force: true });
await mkdir(outputRoot, { recursive: true });

for (const entry of await readdir(repositoryRoot, { withFileTypes: true })) {
  if (excludedRootEntries.has(entry.name)) {
    continue;
  }

  await cp(
    resolve(repositoryRoot, entry.name),
    resolve(outputRoot, entry.name),
    { recursive: true },
  );
}

await cp(academyBuild, resolve(outputRoot, 'it-academy'), { recursive: true });
