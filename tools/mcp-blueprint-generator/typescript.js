// The generated server registers only the capabilities selected in the wizard.
const adapters = {
    'pure-logic': 'return key.toUpperCase();',
    executor: "return 'Review job ' + key + ' before scheduling';",
    librarian: `const docs = new Map([['demo', 'Welcome to the library'], ['help', 'Use a document key']]);
    return docs.get(key) ?? 'Document unavailable';`,
    database: `const db = new DatabaseSync(required('DATABASE_PATH'), { readOnly: true, timeout: 1000 });
    try {
        return db.prepare('SELECT substr(value,1,513) AS value FROM records WHERE id = ? LIMIT 1').get(key)?.value ?? 'No record';
    } finally { db.close(); }`,
    'rest-bridge': `const base = new URL(required('API_ORIGIN'));
    if (base.protocol !== 'https:' || base.href !== base.origin + '/') throw Error();
    const response = await fetch(new URL('/records/' + key, base), {
        redirect: 'error', signal, headers: { Authorization: 'Bearer ' + required('API_TOKEN') }
    });
    if (!response.ok || !response.body) {
        await response.body?.cancel();
        throw Error();
    }
    let data = '';
    for await (const chunk of response.body.pipeThrough(new TextDecoderStream())) {
        data += chunk;
        if (data.length > 16384) throw Error();
    }
    return z.object({ value: z.string().max(512) }).parse(JSON.parse(data)).value;`
};

function domain(a) {
    return `${a.pattern === 'database' ? "import { DatabaseSync } from 'node:sqlite';" : ''}
import process from 'node:process';
import { z } from 'zod';

export function required(name: string) {
    const value = process.env[name];
    if (!value) throw Error('Configure ' + name);
    return value;
}

export const input = z.strictObject({ key: z.string().regex(/^[a-z0-9_-]{1,48}$/) });
export const output = z.strictObject({
    key: input.shape.key, value: z.string().min(1).max(512)${a.stateful ? ', sequence: z.number().int().positive()' : ''}
});
${a.stateful ? `
// One bounded workflow counter per principal. Eviction or restart resets progress.
const counters = new Map<string, number>();
function next(actor: string) {
    const n = (counters.get(actor) ?? 0) + 1;
    counters.delete(actor);
    if (counters.size >= 1024) counters.delete(counters.keys().next().value!);
    counters.set(actor, n);
    return n;
}` : ''}

async function read(key: string, signal: AbortSignal) {
    ${adapters[a.pattern]}
}

export async function lookup(key: string, actor: string, cancel: AbortSignal) {
    const signal = AbortSignal.any([cancel, AbortSignal.timeout(5000)]);
    signal.throwIfAborted();
    const value = await read(input.parse({ key }).key, signal);
    signal.throwIfAborted();
    return output.parse({ key, value${a.stateful ? ', sequence: next(actor)' : ''} });
}
`;
}

function capabilities(a) {
    return `
function build(actor: string, canWrite: boolean) {
    const server = new McpServer({ name: '${a.name}', version: '1.0.0' });
${a.tools ? `
    server.registerTool('lookup', {
        description: '${a.description}',
        inputSchema: input, outputSchema: output,
        annotations: { readOnlyHint: true, openWorldHint: ${a.rest} }
    }, async ({ key }, ctx) => {
        try {
            const result = await lookup(key, actor, ctx.mcpReq.signal);
            console.error('lookup ok');
            return { structuredContent: result, content: [{ type: 'text', text: ${a.consumer === 'human' ? 'result.value' : 'JSON.stringify(result)'} }] };
        } catch {
            console.error('lookup failed');
            return { isError: true, content: [{ type: 'text', text: 'Lookup unavailable' }] };
        }
    });
` : ''}${a.write ? `
    server.registerTool('enqueue', {
        description: 'Queue one job after independent operator approval for this exact actor and key.',
        inputSchema: input, outputSchema: z.strictObject({ queued: z.boolean() }),
        annotations: { readOnlyHint: false, destructiveHint: false, idempotentHint: false, openWorldHint: false }
    }, async ({ key }, ctx) => {
        try {
            ctx.mcpReq.signal.throwIfAborted();
            if (!canWrite) throw Error();
            const dir = required('APPROVAL_DIR');
            if (!isAbsolute(dir)) throw Error();
            // Consume a single operator grant by moving it into the outbox.
            renameSync(join(dir, actor + '.' + key + '.approved'), join(dir, randomUUID() + '.' + actor + '.' + key + '.queued'));
            console.error('enqueue accepted');
            return { structuredContent: { queued: true }, content: [{ type: 'text', text: 'Queued' }] };
        } catch {
            console.error('enqueue denied');
            return { isError: true, content: [{ type: 'text', text: 'Write scope and operator approval required' }] };
        }
    });
` : ''}${a.resources ? `
    server.registerResource('sample', 'records://catalog/demo', { mimeType: 'application/json' },
        async (uri, ctx) => {
            try {
                const data = await lookup('demo', actor, ctx.mcpReq.signal);
                return { contents: [{ uri: uri.href, mimeType: 'application/json', text: JSON.stringify(data) }] };
            } catch { throw Error('Resource unavailable'); }
        });
` : ''}
    server.registerPrompt('review', { description: 'Review a record safely' }, () => ({
        messages: [{ role: 'user', content: { type: 'text', text: '${a.prompt}' } }]
    }));
    return server;
}
`;
}

function http(a) {
    return `
const issuer = required('ISSUER');
const resource = required('RESOURCE_URL');
const origin = new URL(resource).origin;
if (!issuer.startsWith('https://') || !resource.startsWith('https://') || resource !== origin + '/mcp') throw Error('Invalid OAuth URLs');
const key = await importSPKI(readFileSync(required('PUBLIC_KEY_FILE'), 'utf8'), 'RS256');
const metadata = '/.well-known/oauth-protected-resource/mcp';
const scopes = ['mcp:read'${a.write ? ", 'mcp:write'" : ''}${a.enterprise ? ", 'mcp:internal'" : ''}];
const challenge = 'Bearer resource_metadata="' + origin + metadata + '", scope="' + scopes.join(' ') + '"';
let remaining = 120;
const reset = setInterval(() => { remaining = 120; }, 60000);
const http = createServer({ requestTimeout: 10000, headersTimeout: 5000 }, async (req, res) => {
    const stop = (code: number) => { res.writeHead(code); res.end(); };
    if (!['127.0.0.1:8000', 'localhost:8000'].includes(req.headers.host ?? '') ||
        (req.headers.origin !== undefined && req.headers.origin !== origin)) return stop(403);
    if (remaining <= 0) return stop(429);
    remaining--;
    if (req.method === 'GET' && req.url === metadata) {
        res.setHeader('Content-Type', 'application/json');
        return void res.end(JSON.stringify({ resource, authorization_servers: [issuer], scopes_supported: scopes }));
    }
    if (req.url !== '/mcp') return stop(404);
    let claims;
    try {
        const auth = req.headers.authorization;
        if (!auth?.startsWith('Bearer ')) throw Error();
        claims = (await jwtVerify(auth.slice(7), key, { algorithms: ['RS256'], issuer, audience: resource,
            typ: 'at+jwt', requiredClaims: ['exp','sub','iat'] })).payload;
        if (!claims.sub || !/^[a-zA-Z0-9_-]{1,64}$/.test(claims.sub)) throw Error();
    } catch {
        res.setHeader('WWW-Authenticate', challenge);
        return stop(401);
    }
    const granted = typeof claims.scope === 'string' ? claims.scope.split(' ') : [];
    if (!granted.includes('mcp:read')${a.enterprise ? " || !granted.includes('mcp:internal')" : ''}) {
        res.setHeader('WWW-Authenticate', challenge + ', error="insufficient_scope"');
        return stop(403);
    }
    const actor = claims.sub;
    const handler = createMcpHandler(() => build(actor, granted.includes('mcp:write')), {
        responseMode: 'auto', maxRequestBodySize: 65536
    });
    res.once('close', () => { void handler.close(); });
    try {
        await toNodeHandler(handler, { maxRequestBodySize: 65536 })(req, res);
    } catch {
        console.error('request failed');
        if (!res.headersSent) stop(500);
        else res.end();
    }
});
http.maxConnections = 64;
http.listen(8000, '127.0.0.1');
process.once('SIGTERM', () => { clearInterval(reset); http.close(); });
`;
}

export function typescript(a) {
    const files = {};
    const imports = [
        "import { McpServer } from '@modelcontextprotocol/server';",
        a.remote ? `import { createServer } from 'node:http';
import { createMcpHandler } from '@modelcontextprotocol/server';
import { readFileSync } from 'node:fs';
import { toNodeHandler } from '@modelcontextprotocol/node';
import { importSPKI, jwtVerify } from 'jose';` :
            "import { serveStdio } from '@modelcontextprotocol/server/stdio';",
        a.write ? `import { randomUUID } from 'node:crypto';
import { renameSync } from 'node:fs';
import { isAbsolute, join } from 'node:path';` : ''
    ];
    if (a.module) {
        files['src/' + a.module + '.ts'] = domain(a);
        imports.push(`import { lookup, input, output, required } from './${a.module}.js';
import process from 'node:process';
import { z } from 'zod';`);
    } else imports.push(domain(a));
    files['src/server.ts'] = imports.join('\n') + capabilities(a) + (a.remote ? http(a) : `
const server = serveStdio(() => build('local', true));
process.once('SIGTERM', () => { void server.close(); });
`);
    files['package.json'] = JSON.stringify({
        name: a.name, version: '1.0.0', private: true, type: 'module', author: a.author,
        engines: { node: '>=24.13' },
        scripts: { build: 'tsc', start: 'node dist/server.js', test: 'npm run build && node test.mjs' },
        dependencies: { '@modelcontextprotocol/server': '2.6.0', zod: '4.6.7',
            ...(a.remote && { '@modelcontextprotocol/node': '2.1.3', jose: '6.3.1' }) },
        devDependencies: { '@modelcontextprotocol/client': '2.6.0', '@types/node': '24.19.5', typescript: '6.0.3' }
    }, null, 2);
    files['tsconfig.json'] = JSON.stringify({ compilerOptions: {
        target: 'ES2024', module: 'NodeNext', strict: true, types: ['node'], rootDir: 'src', outDir: 'dist', skipLibCheck: true
    }, include: ['src/**/*.ts'] }, null, 2);
    return files;
}
