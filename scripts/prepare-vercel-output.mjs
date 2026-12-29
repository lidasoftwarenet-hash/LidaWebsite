import { cp, mkdir, readdir, rm } from 'node:fs/promises';
import { dirname, relative, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { isPublicPath } from './public-files.mjs';

const scriptDirectory = dirname(fileURLToPath(import.meta.url));
const repositoryRoot = resolve(scriptDirectory, '..');
const outputRoot = resolve(repositoryRoot, '.vercel-output');
const academyBuild = resolve(repositoryRoot, 'it-academy', 'dist');

function isPublicSource(source) {
  return isPublicPath(relative(repositoryRoot, source).split(sep).join('/'));
}

await rm(outputRoot, { recursive: true, force: true });
await mkdir(outputRoot, { recursive: true });

for (const entry of await readdir(repositoryRoot, { withFileTypes: true })) {
  const source = resolve(repositoryRoot, entry.name);
  if (!isPublicSource(source)) {
    continue;
  }

  await cp(source, resolve(outputRoot, entry.name), { recursive: true, filter: isPublicSource });
}

await cp(academyBuild, resolve(outputRoot, 'it-academy'), { recursive: true });
