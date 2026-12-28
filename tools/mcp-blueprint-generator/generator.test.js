import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { architecture, choices, generate, normalize, scaffold } from './generator.js';

const standard = {
    mcpType: 'hybrid', language: 'typescript', pattern: 'pure-logic', deployment: 'local',
    stateModel: 'stateless', consumer: 'both', sideEffects: 'none', expectedSize: 'small'
};

test('each wizard card corresponds to a supported option', () => {
    const html = readFileSync(new URL('mcp-blueprint-generator.html', import.meta.url), 'utf8');
    const rendered = [...html.matchAll(/(?:data-value|<option value)="([^"]+)"/g)].map(match => match[1]);
    assert.deepEqual(rendered.sort(), Object.values(choices).flat().sort());
});

test('every valid wizard combination produces consistent files and capability registrations', () => {
    let count = 0;
    function visit(options, [key, ...rest]) {
        if (key) {
            for (const value of choices[key]) visit({ ...options, [key]: value }, rest);
            return;
        }
        if (options.mcpType === 'data-only' && options.sideEffects === 'controlled') return;
        const a = architecture(options);
        const files = generate(options);
        const source = files[a.ts ? 'src/server.ts' : 'server.py'];
        assert.equal(/registerTool\('lookup'|async def lookup\(/.test(source), a.tools);
        assert.equal(/registerTool\('enqueue'|async def enqueue\(/.test(source), a.write);
        assert.equal(source.includes('records://catalog/demo'), a.resources);
        assert.equal(source.includes('mcp:internal'), a.enterprise);
        assert.equal(source.includes('RESOURCE_URL'), a.remote);
        assert.ok(source.includes(a.prompt));
        assert.ok(files[a.ts ? 'test.mjs' : 'test.py'].includes('2026-07-28'));
        assert.equal(files['.env.example'].includes('APPROVAL_DIR='), a.write);
        assert.equal(files['.env.example'].includes('DATABASE_PATH='), a.database);
        assert.equal(files['.env.example'].includes('API_TOKEN='), a.rest);
        assert.equal(files['.env.example'].includes('ISSUER='), a.remote);
        const config = JSON.parse(files['clients/claude-code/.mcp.json']).mcpServers[a.name];
        assert.deepEqual(config, JSON.parse(files['clients/vscode/.vscode/mcp.json']).servers[a.name]);
        assert.equal(config.type, a.remote ? 'http' : 'stdio');
        assert.ok(files[a.remote ? 'clients/claude-desktop.md' : 'clients/claude_desktop_config.json']);
        const domain = a.module ? files[a.ts ? 'src/' + a.module + '.ts' : a.module + '.py'] : source;
        assert.equal(domain.includes('sequence'), a.stateful);
        count++;
    }
    visit({}, Object.keys(choices));
    assert.equal(count, 2700);
});

test('shared configuration cannot introduce code or enable data-only writes', () => {
    const clean = normalize({ ...standard, name: '../../A; touch oops', author: '<script>\nEOF',
        mcpType: 'data-only', sideEffects: 'controlled', malicious: 'ignored' });
    assert.equal(clean.name, 'a-touch-oops');
    assert.equal(clean.author, 'scriptEOF');
    assert.equal(clean.sideEffects, 'none');
    assert.equal(clean.malicious, undefined);
    assert.throws(() => generate({ ...standard, pattern: '__proto__' }));
    assert.throws(() => scaffold({ '../outside': 'x' }, 'sample'));
});

test('Bash scaffolder reproduces source and refuses to overwrite an existing folder', () => {
    const cwd = mkdtempSync(join(tmpdir(), 'lida-scaffold-'));
    try {
        const files = { ...generate(standard), 'nested/example': 'LIDA_FILE\n$HOME\n$(echo data)' };
        const run = () => execFileSync('bash', ['-c', scaffold(files, 'starter')], { cwd, timeout: 10000, stdio: 'pipe' });
        run();
        for (const [file, content] of Object.entries(files)) {
            assert.equal(readFileSync(join(cwd, 'starter', file), 'utf8').trimEnd(), content.trimEnd());
        }
        assert.throws(run);
    } finally {
        rmSync(cwd, { recursive: true, force: true });
    }
});
