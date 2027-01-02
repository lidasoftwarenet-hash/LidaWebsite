// Development files that must never be part of the published site.
export const excludedRootEntries = new Set([
  '.git',
  '.github',
  '.gitignore',
  '.claude',
  '.idea',
  '.vercel',
  '.vercel-output',
  '.vscode',
  'api',
  'clean.js',
  'clean_js.js',
  'footer-preview.html',
  'it-academy',
  'migrate.js',
  'nav-preview.html',
  'node_modules',
  'old',
  'package-lock.json',
  'package.json',
  'proxy.js',
  'scratch_build_rag.js',
  'scratch_final_rag.js',
  'scratch_rag_css.css',
  'scratch_rescue_rag.js',
  'scripts',
  'server',
  'test_script.js',
  'test_script2.js',
  'test_script3.js',
  'test_script4.js',
  'tests',
  'toolsai-hallucination-spotter',
  'toolsai-hallucination-spotterserver',
  'vercel.json',
]);

const excludedPaths = new Set([
  'tools/ai-cost-lab',
  'tools/ai-hallucination-spotter/server',
  'tools/ai-selector/browser_test.py',
  'tools/docker-lens/docker-lens-tests.js',
  'tools/docker-lens/package-lock.json',
  'tools/docker-lens/package.json',
  'tools/gitCheat/git-cheat-backup.html',
  'tools/jsonToProtobuf/tests.html',
  'tools/jsonToZod/json-to-zod-tests.js',
  'tools/promptPilot/tests',
  'tools/toolSList/validate-catalog.js',
  'tutorials/mcp.html',
]);

const excludedNamePattern = /(\.md|\.test\.(js|cjs|mjs)|^\.DS_Store|^\.gitkeep)$/;

/** @param {string} relativePath Path from the repository root, with forward slashes. */
export function isPublicPath(relativePath) {
  const segments = relativePath.split('/');
  return !excludedRootEntries.has(segments[0])
    && !excludedPaths.has(relativePath)
    && !excludedNamePattern.test(segments.at(-1));
}
