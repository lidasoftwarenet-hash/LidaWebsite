const adapters = {
    'pure-logic': 'return key.upper()',
    executor: 'return f"Review job {key} before scheduling"',
    librarian: 'return {"demo": "Welcome to the library", "help": "Use a document key"}.get(key, "Document unavailable")',
    database: `uri = Path(os.environ["DATABASE_PATH"]).resolve().as_uri() + "?mode=ro"
    with closing(sqlite3.connect(uri, uri=True, timeout=1)) as db:
        row = db.execute("SELECT substr(value,1,513) FROM records WHERE id = ? LIMIT 1", (key,)).fetchone()
        return row[0] if row else "No record"`,
    'rest-bridge': `base = urlsplit(os.environ["API_ORIGIN"])
    if (base.scheme != "https" or not base.hostname or base.username is not None
            or base.path not in ("", "/") or base.query or base.fragment):
        raise ValueError("Invalid origin")
    headers = {"Authorization": "Bearer " + os.environ["API_TOKEN"]}
    async with httpx.AsyncClient(timeout=5, follow_redirects=False, trust_env=False) as client:
        async with client.stream("GET", "https://" + base.netloc + "/records/" + key, headers=headers) as response:
            response.raise_for_status()
            data = bytearray()
            async for chunk in response.aiter_bytes():
                data.extend(chunk)
                if len(data) > 16384:
                    raise ValueError("Record too large")
            return json.loads(data)["value"]`
};

function domain(a) {
    return `import asyncio
import json
import os
from pathlib import Path
from typing import Annotated
from pydantic import BaseModel, ConfigDict, Field
${a.rest ? 'import httpx2 as httpx\nfrom urllib.parse import urlsplit' : ''}
${a.pattern === 'database' ? 'import sqlite3\nfrom contextlib import closing' : ''}

Key = Annotated[str, Field(strict=True, pattern=r"^[a-z0-9_-]{1,48}$")]


class Record(BaseModel):
    model_config = ConfigDict(strict=True, extra="forbid")
    key: Key
    value: str = Field(min_length=1, max_length=512)
${a.stateful ? `    sequence: int = Field(gt=0)


_counters: dict[str, int] = {}


def next_step(actor: str) -> int:
    count = _counters.pop(actor, 0) + 1
    if len(_counters) >= 1024:
        del _counters[next(iter(_counters))]
    _counters[actor] = count
    return count
` : ''}

async def read(key: Key) -> str:
    ${adapters[a.pattern]}


async def resolve(key: Key, actor: str) -> Record:
    async with asyncio.timeout(5):
        value = await read(key)
        return Record(key=key, value=value${a.stateful ? ', sequence=next_step(actor)' : ''})
`;
}

function auth(a) {
    return `import re
import time
from urllib.parse import urlsplit

import jwt
import uvicorn
from cryptography.hazmat.primitives.serialization import load_pem_public_key
from mcp.server.auth.settings import AuthSettings
from mcp.server.auth.provider import AccessToken
from mcp.server.auth.middleware.auth_context import get_access_token
from mcp.server.transport_security import TransportSecuritySettings
from pydantic import AnyHttpUrl
from starlette.responses import Response

issuer = os.environ["ISSUER"]
resource = os.environ["RESOURCE_URL"]
origin = "https://" + urlsplit(resource).netloc
if not issuer.startswith("https://") or resource != origin + "/mcp":
    raise ValueError("Invalid OAuth URLs")
public_key = load_pem_public_key(Path(os.environ["PUBLIC_KEY_FILE"]).read_bytes())


class Verifier:
    async def verify_token(self, token: str) -> AccessToken | None:
        try:
            claims = jwt.decode(token, public_key, algorithms=["RS256"], audience=resource,
                                issuer=issuer, options={"require": ["exp", "iat", "sub"]})
            if jwt.get_unverified_header(token).get("typ") != "at+jwt":
                return None
            if not re.fullmatch(r"[a-zA-Z0-9_-]{1,64}", claims["sub"]):
                return None
            return AccessToken(token=token, client_id=claims.get("client_id", claims["sub"]),
                               subject=claims["sub"], scopes=claims["scope"].split(),
                               expires_at=claims["exp"], resource=resource)
        except (jwt.InvalidTokenError, ValueError, TypeError, KeyError, AttributeError):
            return None


def identity() -> tuple[str, bool]:
    token = get_access_token()
    if not token or not token.subject:
        raise PermissionError("Authentication required")
    return token.subject, "mcp:write" in token.scopes


required_scopes = ["mcp:read"${a.enterprise ? ', "mcp:internal"' : ''}]
server = MCPServer("${a.name}", version="1.0.0", token_verifier=Verifier(),
                   auth=AuthSettings(issuer_url=AnyHttpUrl(issuer), resource_server_url=AnyHttpUrl(resource),
                                     required_scopes=required_scopes, validate_token_resource=True,
                                     scopes_supported=required_scopes${a.write ? ' + ["mcp:write"]' : ''}))
`;
}

const http = `
hosts = ["localhost:8000", "127.0.0.1:8000"]
transport = server.streamable_http_app(
    stateless_http=True, json_response=True, json_cancel_on_disconnect=True,
    max_request_body_size=65536,
    transport_security=TransportSecuritySettings(allowed_hosts=hosts, allowed_origins=[origin]),
)
window, remaining = time.monotonic(), 120


async def app(scope, receive, send):
    global window, remaining
    if scope["type"] == "http":
        headers = dict(scope["headers"])
        if headers.get(b"host", b"").decode("latin1") not in hosts or (
                b"origin" in headers and headers[b"origin"].decode("latin1") != origin):
            return await Response(status_code=403)(scope, receive, send)
        if time.monotonic() - window >= 60:
            window, remaining = time.monotonic(), 120
        if remaining <= 0:
            return await Response(status_code=429)(scope, receive, send)
        remaining -= 1
    await transport(scope, receive, send)


if __name__ == "__main__":
    uvicorn.run(app, host="127.0.0.1", port=8000, limit_concurrency=64, timeout_keep_alive=5,
                proxy_headers=False, access_log=False)
`;

export function python(a) {
    const files = {};
    const parts = ['import logging', 'from mcp.server import MCPServer', 'from mcp.types import ToolAnnotations', 'from mcp.server.mcpserver.exceptions import ToolError, ResourceError'];
    if (a.module) {
        files[a.module + '.py'] = domain(a);
        if (a.module.includes('/')) files['core/__init__.py'] = '';
        parts.push('import os\nfrom pathlib import Path\nfrom ' + a.module.replace('/', '.') + ' import Key, Record, resolve');
    } else parts.push(domain(a));
    if (a.write) parts.push('from uuid import uuid4\nfrom pydantic import BaseModel');
    parts.push(a.remote ? auth(a) : `
server = MCPServer("${a.name}", version="1.0.0")


def identity() -> tuple[str, bool]:
    return "local", True
`);
    parts.push(`
async def load(key: Key) -> Record:
    try:
        record = await resolve(key, identity()[0])
        logging.info("lookup ok")
        return record
    except Exception:
        logging.warning("lookup failed")
        raise ToolError("Lookup unavailable") from None
`);
    if (a.tools) parts.push(`
@server.tool(annotations=ToolAnnotations(readOnlyHint=True, openWorldHint=${a.rest ? 'True' : 'False'}))
async def lookup(key: Key) -> Record:
    """${a.description}"""
    return await load(key)
`);
    if (a.write) parts.push(`
class Receipt(BaseModel):
    queued: bool


@server.tool(annotations=ToolAnnotations(readOnlyHint=False, destructiveHint=False,
                                         idempotentHint=False, openWorldHint=False))
async def enqueue(key: Key) -> Receipt:
    """Queue a job with independent operator approval for this actor and key."""
    try:
        actor, allowed = identity()
        folder = Path(os.environ["APPROVAL_DIR"])
        if not allowed or not folder.is_absolute():
            raise PermissionError
        grant = folder / f"{actor}.{key}.approved"
        grant.rename(folder / f"{uuid4()}.{actor}.{key}.queued")
        logging.info("enqueue accepted")
        return Receipt(queued=True)
    except Exception:
        logging.warning("enqueue denied")
        raise ToolError("Write scope and operator approval required") from None
`);
    if (a.resources) parts.push(`
@server.resource("records://catalog/demo", mime_type="application/json")
async def sample() -> str:
    """Read the demo record without granting write access."""
    try:
        return (await load("demo")).model_dump_json()
    except ToolError:
        raise ResourceError("Resource unavailable") from None
`);
    parts.push(`
@server.prompt()
def review() -> str:
    """Review a record safely."""
    return "${a.prompt}"
`);
    parts.push(a.remote ? http : '\nif __name__ == "__main__":\n    server.run(transport="stdio")\n');
    files['server.py'] = parts.join('\n');
    files['requirements.txt'] = ['mcp==2.4.1', 'pydantic==2.14.4',
        ...(a.rest || a.remote ? ['httpx2==2.18.3'] : []),
        ...(a.remote ? ['uvicorn==0.58.0','PyJWT[crypto]==2.15.1','cryptography==51.0.1','starlette==1.11.2'] : [])
    ].join('\n') + '\n';
    return files;
}
