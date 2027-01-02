/**
 * LiDa Dev Toolbox — Catalog Validation Script
 *
 * Validates tools.json for structure, data quality, and consistency.
 *
 * Run with: node tools/toolSList/validate-catalog.js
 *
 * Exit code 0 = all checks passed (warnings may still be reported).
 * Exit code 1 = one or more errors detected.
 */

import { readFileSync, existsSync } from 'fs';
import { resolve, dirname } from 'path';
import { fileURLToPath } from 'url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const catalogPath = resolve(__dirname, 'tools.json');

// ── Configuration ─────────────────────────────────────────────────────────────

const VALID_PRICING = new Set(['Free', 'Open Source', 'Freemium', 'Paid', 'Usage-Based']);

const VALID_CATEGORIES = new Set([
    'AI & Coding Assistants',
    'AI & Productivity Tools',
    'Agent Frameworks',
    'API Development & Testing',
    'Backend Frameworks',
    'Browser Dev Tools & Extensions',
    'Cloud & DevOps Tools',
    'Databases & ORMs',
    'Developer Productivity',
    'Frontend Frameworks',
    'IDE & Code Editors',
    'LLM Evaluation & Observability',
    'Local AI & Open Models',
    'Media',
    'RAG & Vector Databases',
    'Security & Authentication Tools',
    'Testing & QA Tools',
    'UI & Design Tools',
]);

// Internal URL prefixes that must resolve to a file within the project
const INTERNAL_PATH_PREFIX = '../../tools/';

// Known internal HTML tool pages (relative paths used in tools.json)
const KNOWN_INTERNAL_TOOLS = new Set([
    '../../tools/mcp-blueprint-generator/mcp-blueprint-generator.html',
    '../../tools/ai-cost-lab/index.html',
    '../../tools/ai-dev-radar/index.html',
    '../../tools/ai-status/index.html',
    '../../tools/ai-hallucination-spotter/ai-hallucination-spotter.html',
    '../../tools/json-to-zod/json-to-zod-converter.html',
    '../../tools/prompt-pilot/prompt-pilot.html',
    '../../tools/jenkins-pipeline-visualizer/jenkins-pipeline-visualizer.html',
    '../../tools/interview-prep/interview-prep.html',
    '../../tools/mcp-tutorial/mcp-tutorial.html',
    '../../tools/couch-to-cloud/couch-to-cloud.html',
]);

const REQUIRED_FIELDS = ['id', 'category', 'name', 'description', 'useCase', 'url', 'tags', 'pricing'];

const VERIFICATION_STATUS_VALUES = new Set(['verified', 'needs-review', 'unverified']);

// ── Test Framework ─────────────────────────────────────────────────────────────

let errors = 0;
let warnings = 0;
const errorList = [];
const warningList = [];

function error(message) {
    errors++;
    errorList.push(message);
}

function warn(message) {
    warnings++;
    warningList.push(message);
}

// ── Load catalog ──────────────────────────────────────────────────────────────

if (!existsSync(catalogPath)) {
    console.error('ERROR: tools.json not found at', catalogPath);
    process.exit(1);
}

let tools;
try {
    const raw = readFileSync(catalogPath, 'utf8');
    tools = JSON.parse(raw);
} catch (err) {
    console.error('ERROR: tools.json is not valid JSON.', err.message);
    process.exit(1);
}

console.log(`Loaded tools.json — ${tools.length} entries\n`);

// ── Check 1: Root is an array ─────────────────────────────────────────────────
if (!Array.isArray(tools)) {
    error('tools.json root must be an array.');
}

// ── Check 2: Required fields on every entry ───────────────────────────────────
for (const tool of tools) {
    for (const field of REQUIRED_FIELDS) {
        if (tool[field] === undefined || tool[field] === null || tool[field] === '') {
            error(`[${tool.name || tool.id || '?'}] Missing required field: "${field}"`);
        }
    }
}

// ── Check 3: Unique names (IDs are computed from names by script.js) ──────────
const nameCount = {};
for (const tool of tools) {
    nameCount[tool.name] = (nameCount[tool.name] || 0) + 1;
}
for (const [name, count] of Object.entries(nameCount)) {
    if (count > 1) {
        error(`Duplicate tool name: "${name}" (appears ${count} times)`);
    }
}

// ── Check 4: Unique IDs in the JSON (even though script.js overwrites them) ───
const idCount = {};
for (const tool of tools) {
    if (tool.id) {
        idCount[tool.id] = (idCount[tool.id] || 0) + 1;
    }
}
for (const [id, count] of Object.entries(idCount)) {
    if (count > 1) {
        warn(`Duplicate JSON id: "${id}" (note: script.js overwrites all IDs from names anyway)`);
    }
}

// ── Check 5: Valid categories ─────────────────────────────────────────────────
for (const tool of tools) {
    if (!VALID_CATEGORIES.has(tool.category)) {
        error(`[${tool.name}] Unknown category: "${tool.category}"`);
    }
}

// ── Check 6: Valid pricing values ─────────────────────────────────────────────
for (const tool of tools) {
    if (!VALID_PRICING.has(tool.pricing)) {
        error(`[${tool.name}] Invalid pricing: "${tool.pricing}". Must be one of: ${[...VALID_PRICING].join(', ')}`);
    }
}

// ── Check 7: Tags must be a non-empty array of strings ───────────────────────
for (const tool of tools) {
    if (!Array.isArray(tool.tags)) {
        error(`[${tool.name}] "tags" must be an array.`);
    } else if (tool.tags.length === 0) {
        warn(`[${tool.name}] "tags" array is empty.`);
    } else {
        for (const tag of tool.tags) {
            if (typeof tag !== 'string' || tag.trim() === '') {
                error(`[${tool.name}] Tags must be non-empty strings. Found: ${JSON.stringify(tag)}`);
            }
        }
    }
}

// ── Check 8: URL format ───────────────────────────────────────────────────────
const URL_PATTERN = /^https?:\/\/.+/;
const INTERNAL_PATTERN = /^\.\.\//;

for (const tool of tools) {
    if (!tool.url) continue;
    const isInternal = INTERNAL_PATTERN.test(tool.url);
    const isAbsolute = URL_PATTERN.test(tool.url);
    if (!isInternal && !isAbsolute) {
        error(`[${tool.name}] URL is not a valid absolute URL or relative path: "${tool.url}"`);
    }
}

// ── Check 9: Internal link targets exist on disk ─────────────────────────────
let internalChecked = 0;
let internalMissing = 0;
for (const tool of tools) {
    if (!tool.url || !INTERNAL_PATTERN.test(tool.url)) continue;
    internalChecked++;
    // Resolve the relative path from the catalog directory
    const targetPath = resolve(__dirname, tool.url);
    if (!existsSync(targetPath)) {
        error(`[${tool.name}] Internal link target does not exist: "${tool.url}" (resolved: ${targetPath})`);
        internalMissing++;
    }
}

// ── Check 10: Verification metadata consistency ───────────────────────────────
let verifiedCount = 0;
let needsReviewCount = 0;
for (const tool of tools) {
    if (tool.verificationStatus !== undefined) {
        if (!VERIFICATION_STATUS_VALUES.has(tool.verificationStatus)) {
            warn(`[${tool.name}] Invalid verificationStatus: "${tool.verificationStatus}"`);
        }
        if (tool.verificationStatus === 'verified') {
            verifiedCount++;
            if (!tool.lastVerified) {
                warn(`[${tool.name}] verificationStatus is "verified" but no lastVerified date is set.`);
            }
        }
        if (tool.verificationStatus === 'needs-review') {
            needsReviewCount++;
        }
    }
}

// ── Check 11: Description and useCase are non-trivially short ────────────────
for (const tool of tools) {
    if (tool.description && tool.description.length < 20) {
        warn(`[${tool.name}] Description is suspiciously short (${tool.description.length} chars): "${tool.description}"`);
    }
    if (tool.useCase && tool.useCase.length < 20) {
        warn(`[${tool.name}] useCase is suspiciously short (${tool.useCase.length} chars): "${tool.useCase}"`);
    }
}

// ── Check 12: No raw formatting artifacts ────────────────────────────────────
for (const tool of tools) {
    if (tool.description && tool.description.includes(' , ')) {
        warn(`[${tool.name}] Description contains " , " formatting artifact.`);
    }
    if (tool.useCase && tool.useCase.includes(' , ')) {
        warn(`[${tool.name}] useCase contains " , " formatting artifact.`);
    }
}

// ── Check 13: Warn on discontinued/historical entries still marked as active ──
const discontinuedKeywords = ['discontinued', 'archived', 'deprecated', 'historical reference', 'no longer'];
for (const tool of tools) {
    const lowerDesc = (tool.description || '').toLowerCase();
    const isNoted = discontinuedKeywords.some(kw => lowerDesc.includes(kw));
    if (isNoted && tool.verificationStatus !== 'verified') {
        warn(`[${tool.name}] Description mentions discontinued/archived status but verificationStatus is not "verified". Manual review recommended.`);
    }
}

// ── Check 14: script.js ID-override known issue ───────────────────────────────
// Note this in warnings for awareness
warn('KNOWN ISSUE in script.js line 63: All tool IDs are overwritten at runtime with name-derived slugs, making the JSON "id" field non-functional. Any tool renamed will break existing saved favorites. Recommend fixing script.js to use the JSON id as the stable identifier.');

// ── Summary ───────────────────────────────────────────────────────────────────

console.log('='.repeat(60));
console.log('VALIDATION SUMMARY');
console.log('='.repeat(60));
console.log(`Total entries:        ${tools.length}`);
console.log(`Internal URLs checked: ${internalChecked}`);
console.log(`Internal URLs missing: ${internalMissing}`);
console.log(`Verified entries:     ${verifiedCount}`);
console.log(`Needs review:         ${needsReviewCount}`);
console.log('');

const pricingGroups = {};
tools.forEach(t => { pricingGroups[t.pricing] = (pricingGroups[t.pricing] || 0) + 1; });
console.log('Pricing distribution:');
for (const [k, v] of Object.entries(pricingGroups)) {
    console.log(`  ${k.padEnd(16)} ${v}`);
}
console.log('');

const categoryGroups = {};
tools.forEach(t => { categoryGroups[t.category] = (categoryGroups[t.category] || 0) + 1; });
console.log('Category distribution:');
for (const [k, v] of Object.entries(categoryGroups).sort((a, b) => b[1] - a[1])) {
    console.log(`  ${k.padEnd(40)} ${v}`);
}
console.log('');

if (errors > 0) {
    console.log(`ERRORS (${errors}):`);
    errorList.forEach(e => console.log('  ✗', e));
    console.log('');
}

if (warnings > 0) {
    console.log(`WARNINGS (${warnings}):`);
    warningList.forEach(w => console.log('  ⚠', w));
    console.log('');
}

console.log('─'.repeat(60));
if (errors === 0) {
    console.log(`✓ Catalog valid — ${errors} errors, ${warnings} warnings.`);
} else {
    console.log(`✗ Catalog has ${errors} error(s) and ${warnings} warning(s). Fix errors before deploying.`);
}

process.exit(errors > 0 ? 1 : 0);
