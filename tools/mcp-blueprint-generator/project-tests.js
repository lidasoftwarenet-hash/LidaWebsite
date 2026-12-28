// Black-box tests use the matching official client and disposable operator state.
export function nodeTest(a) {
    return `import assert from 'node:assert/strict';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { setTimeout as sleep } from 'node:timers/promises';
import { Client, StreamableHTTPClientTransport } from '@modelcontextprotocol/client';
import { StdioClientTransport } from '@modelcontextprotocol/client/stdio';
${a.remote ? `import { spawn } from 'node:child_process';
import { generateKeyPair, exportSPKI, SignJWT } from 'jose';` : ''}
${a.database ? "import { DatabaseSync } from 'node:sqlite';" : ''}

const dir = mkdtempSync(join(tmpdir(), 'test-mcp-'));
const env = { APPROVAL_DIR: dir, DATABASE_PATH: join(dir, 'test.db') };
const client = new Client({ name: 'smoke', version: '1.0.0' }, { versionNegotiation: { mode: 'auto' } });
let child;
try {
${a.database ? `    const db = new DatabaseSync(env.DATABASE_PATH);
    db.exec("CREATE TABLE records(id TEXT PRIMARY KEY,value TEXT); INSERT INTO records VALUES ('demo','example')");
    db.close();` : ''}
${a.remote ? `    const { publicKey, privateKey } = await generateKeyPair('RS256');
    env.PUBLIC_KEY_FILE = join(dir, 'test.pem');
    writeFileSync(env.PUBLIC_KEY_FILE, await exportSPKI(publicKey));
    env.ISSUER = 'https://identity.example.org/';
    env.RESOURCE_URL = 'https://service.example.org/mcp';
    const sign = scope => new SignJWT({ scope }).setProtectedHeader({ alg: 'RS256', typ: 'at+jwt' })
        .setIssuer(env.ISSUER).setAudience(env.RESOURCE_URL).setSubject('tester')
        .setIssuedAt().setExpirationTime('2m').sign(privateKey);
    child = spawn(process.execPath, ['dist/server.js'], { env, stdio: 'inherit' });
    const url = new URL('http://127.0.0.1:8000/mcp');
    for (let i = 0; i < 100; i++) {
        if (child.exitCode !== null) throw Error('Server exited');
        if (await fetch(url).catch(() => null)) break;
        await sleep(100);
    }
    const challenge = await fetch(url);
    assert.equal(challenge.status, 401);
    assert.match(challenge.headers.get('www-authenticate'), /resource_metadata/);
    const metadata = await fetch(new URL('/.well-known/oauth-protected-resource/mcp', url));
    assert.equal((await metadata.json()).resource, env.RESOURCE_URL);
    assert.equal((await fetch(url, { headers: { Origin: 'https://other.example.org' } })).status, 403);
    const denied = await sign('${a.enterprise ? 'mcp:read' : 'other'}');
    assert.equal((await fetch(url, { headers: { Authorization: 'Bearer ' + denied } })).status, 403);
    const token = await sign('${a.scopes}');
    const transport = new StreamableHTTPClientTransport(url, {
        requestInit: { headers: { Authorization: 'Bearer ' + token } }
    });` : `    const transport = new StdioClientTransport({ command: process.execPath, args: ['dist/server.js'], env });`}
    await client.connect(transport);
    const caps = client.getServerCapabilities();
    assert.equal(client.getNegotiatedProtocolVersion(), '2026-07-28');
    assert.ok(caps.prompts);
    assert.equal(Boolean(caps.tools), ${a.tools});
    assert.equal(Boolean(caps.resources), ${a.resources});
    assert.ok((await client.getPrompt({ name: 'review' })).messages.length);
${a.tools ? `    const { tools } = await client.listTools();
    assert.deepEqual(tools.map(t => t.name).sort(), ${a.write ? "['enqueue','lookup']" : "['lookup']"});
    assert.ok(tools.find(t => t.name === 'lookup').outputSchema);
    const call = (key, name = 'lookup') => client.callTool({ name, arguments: { key } });
    const result = await call('demo');
    ${a.rest ? 'assert.equal(result.isError, true); // No upstream secrets in tests' : `assert.equal(result.structuredContent.key, 'demo');
    assert.ok(result.structuredContent.value);${a.stateful ? "\n    assert.equal((await call('demo')).structuredContent.sequence, 2);" : ''}`}
    await call('../invalid').then(r => assert.equal(r.isError, true), e => assert.equal(e.code, -32602));` : ''}
${a.write ? `    assert.equal((await call('demo','enqueue')).isError, true);
    writeFileSync(join(dir, '${a.remote ? 'tester' : 'local'}.demo.approved'), '');
    assert.equal((await call('demo','enqueue')).structuredContent.queued, true);
    assert.equal((await call('demo','enqueue')).isError, true);` : ''}
${a.resources ? `    const { resources } = await client.listResources();
    assert.equal(resources[0].uri, 'records://catalog/demo');
    ${a.rest ? "await assert.rejects(client.readResource({ uri: resources[0].uri }));" : "assert.equal(JSON.parse((await client.readResource({ uri: resources[0].uri })).contents[0].text).key, 'demo');"}` : ''}
    console.log('MCP checks passed', client.getNegotiatedProtocolVersion());
} finally {
    await client.close();
    child?.kill();
    rmSync(dir, { recursive: true, force: true });
}
`;
}

export function pythonTest(a) {
    return `import asyncio
import json
import sys
from pathlib import Path
from tempfile import TemporaryDirectory
from mcp import Client, MCPError, StdioServerParameters
${a.database ? 'import sqlite3' : ''}
${a.remote ? `import time
import httpx2 as httpx
import jwt
from cryptography.hazmat.primitives.asymmetric import rsa
from cryptography.hazmat.primitives import serialization


class Bearer(httpx.Auth):
    def __init__(self, token):
        self.token = token

    def auth_flow(self, request):
        request.headers["Authorization"] = "Bearer " + self.token
        yield request


async def connect(env):
    key = rsa.generate_private_key(public_exponent=65537, key_size=2048)
    env.update(ISSUER="https://identity.example.org/", RESOURCE_URL="https://service.example.org/mcp",
               PUBLIC_KEY_FILE=str(Path(env["APPROVAL_DIR"]) / "test.pem"))
    Path(env["PUBLIC_KEY_FILE"]).write_bytes(key.public_key().public_bytes(
        serialization.Encoding.PEM, serialization.PublicFormat.SubjectPublicKeyInfo))

    def sign(scope):
        return jwt.encode(dict(iss=env["ISSUER"], aud=env["RESOURCE_URL"], scope=scope,
                               sub="tester", iat=int(time.time()), exp=int(time.time()) + 120),
                          key, algorithm="RS256", headers={"typ": "at+jwt"})

    child = await asyncio.create_subprocess_exec(sys.executable, "server.py", env=env)
    url = "http://127.0.0.1:8000/mcp"
    try:
        async with httpx.AsyncClient(trust_env=False) as http:
            for _ in range(120):
                if child.returncode is not None:
                    raise RuntimeError("Server exited")
                try:
                    response = await http.get(url)
                    break
                except httpx.ConnectError:
                    await asyncio.sleep(0.1)
            else:
                raise TimeoutError
            assert response.status_code == 401
            assert "resource_metadata" in response.headers["www-authenticate"]
            metadata = await http.get("http://127.0.0.1:8000/.well-known/oauth-protected-resource/mcp")
            assert metadata.json()["resource"] == env["RESOURCE_URL"]
            assert (await http.get(url, headers={"Origin": "https://other.example.org"})).status_code == 403
            assert (await http.get(url, auth=Bearer(sign("${a.enterprise ? 'mcp:read' : 'other'}")))).status_code == 403
        async with Client(url, auth=Bearer(sign("${a.scopes}"))) as client:
            await exercise(client)
    finally:
        if child.returncode is None:
            child.terminate()
            await child.wait()` : `

async def connect(env):
    params = StdioServerParameters(command=sys.executable, args=["server.py"], env=env)
    async with Client(params) as client:
        await exercise(client)`}


async def exercise(client):
    assert client.protocol_version == "2026-07-28"
    caps = client.server_capabilities
    assert caps.prompts is not None
    assert ${a.tools ? 'caps.tools is not None' : 'caps.tools is None or not (await client.list_tools()).tools'}
    assert ${a.resources ? 'caps.resources is not None' : 'caps.resources is None or not (await client.list_resources()).resources'}
    assert (await client.get_prompt("review")).messages
${a.tools ? `    tools = (await client.list_tools()).tools
    assert sorted(t.name for t in tools) == ${a.write ? '["enqueue", "lookup"]' : '["lookup"]'}
    assert next(t for t in tools if t.name == "lookup").output_schema
    result = await client.call_tool("lookup", {"key": "demo"})
    ${a.rest ? 'assert result.is_error  # No upstream secrets in tests' : `assert result.structured_content["key"] == "demo"
    assert result.structured_content["value"]${a.stateful ? '\n    assert (await client.call_tool("lookup", {"key": "demo"})).structured_content["sequence"] == 2' : ''}`}
    try:
        assert (await client.call_tool("lookup", {"key": "../invalid"})).is_error
    except MCPError as error:
        assert error.error.code == -32602` : ''}
${a.write ? `    assert (await client.call_tool("enqueue", {"key": "demo"})).is_error
    (folder / "${a.remote ? 'tester' : 'local'}.demo.approved").touch()
    assert (await client.call_tool("enqueue", {"key": "demo"})).structured_content["queued"]
    assert (await client.call_tool("enqueue", {"key": "demo"})).is_error` : ''}
${a.resources ? `    uri = str((await client.list_resources()).resources[0].uri)
    assert uri == "records://catalog/demo"
    ${a.rest ? `try:
        await client.read_resource(uri)
    except MCPError:
        pass
    else:
        raise AssertionError("Upstream should be unconfigured")` : `assert json.loads((await client.read_resource(uri)).contents[0].text)["key"] == "demo"`}` : ''}
    print("MCP checks passed", client.protocol_version)


if __name__ == "__main__":
    with TemporaryDirectory() as temporary:
        folder = Path(temporary)
        db_path = folder / "test.db"
${a.database ? `        db = sqlite3.connect(db_path)
        db.executescript("CREATE TABLE records(id TEXT PRIMARY KEY,value TEXT); INSERT INTO records VALUES ('demo','example');")
        db.close()` : ''}
        asyncio.run(connect({"APPROVAL_DIR": temporary, "DATABASE_PATH": str(db_path)}))
`;
}
