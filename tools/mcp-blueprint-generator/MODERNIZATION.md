# MCP Blueprint Generator verification

Reviewed 2026-12-28. This report covers only the generator under `tools/mcp-blueprint-generator/`.

## Migration decisions

The old TypeScript scaffold used `@modelcontextprotocol/sdk ^0.6.0`, a low-level server, and a disconnected example tool. The Python scaffold used `mcp>=0.1.0`, the v1 FastMCP import and an optional greeting. Several promised folders, capabilities and integrations had no implementation. The diagram referred to stdio/SSE regardless of the selected project, and the client configuration assumed one runtime.

The stable TypeScript line is split into `@modelcontextprotocol/server` and `@modelcontextprotocol/client` 2.6.0, with `@modelcontextprotocol/node` 2.1.3 for Node HTTP. The old package's latest tag is on the maintenance line. The stable Python SDK is `mcp==2.4.1`, using `mcp.server.MCPServer`. The generated manifests pin direct dependencies. No experimental SDK extensions are required.

The 2026-07-28 specification uses server/discover and per-request version and capability metadata. Protocol sessions and the mandatory initialize handshake were removed in this revision. The SDKs own dispatch, discovery, cancellation and compatibility with older clients. TypeScript uses serveStdio or createMcpHandler with toNodeHandler. In testing, simply using the v2 package with the old connection entry points and client defaults negotiated 2025-11-25. The new tests explicitly assert the current revision. Both languages use stdio or Streamable HTTP. No separate legacy SSE endpoint is generated.

## Wizard and files

- `mcp-blueprint-generator.html` retains the seven steps, branding, previews, diagram controls and downloads. Deployment is selected alongside metadata. A new SQLite pattern joins the REST adapter, document lookup, job preview and pure transformation.
- `script.js` handles choices, intent suggestions, validated share links, responsive previews, guidance, Mermaid and ZIP generation. The file list and Bash export use the same generated artifacts.
- `generator.js` normalizes choices, enforces read-only data projects, and creates manifests, documentation, client examples, development configuration and the scaffold script. The script creates a private directory and refuses to overwrite an existing project.
- `typescript.js` and `python.js` create the respective servers. Small projects use one source file. Medium adds a domain module and large moves it into a core package. The stateful option adds bounded in-memory per-principal workflow counters. The consumer option changes the review prompt for people, agents or both.
- `project-tests.js` generates black-box tests with the official SDK clients. `generator.test.js` tests the generator itself.

Each export includes README.md, MCP_RULES.md, Dockerfile, .dockerignore, .gitignore, .env.example, a development container, a Cursor project rule and client examples. TypeScript adds src/server.ts, package.json, tsconfig.json and test.mjs. Python adds server.py, requirements.txt and test.py. The clients directory has Claude Code, VS Code and Codex examples. Claude Desktop uses a local process configuration or instructions for a remote custom connector. Replace the absolute paths and sample URLs before use.

## Security boundaries

- Tools validate keys and typed results with Zod or Pydantic, exposing JSON Schema and structured content. A data-only project registers resources and a prompt. An action-only project registers tools and a prompt. Python's SDK may advertise an empty capability list for an unused category.
- Local stdio relies on OS isolation. Remote projects listen on loopback behind a TLS proxy. Authentication requires a configured issuer, audience and trusted RSA public key. The server validates signed access tokens, checks scopes and advertises protected resource metadata. Enterprise deployments require an extra internal scope. Only the queue supports writes. Tokens received from clients are never forwarded to the upstream API.
- HTTP includes Host and Origin checks, a 64 KiB request limit, connection limits and a process-wide request budget. Apply tenant quotas, request deadlines and access controls at the gateway. Logs use stderr and avoid record bodies and access tokens.
- REST uses a fixed HTTPS origin, no redirects, a separate service token and bounded response handling. Lookups have a five-second deadline and support SDK cancellation for asynchronous work. SQLite uses read-only connections, a short busy timeout and parameterized queries. Synchronous database and filesystem operations cannot be interrupted mid-call.
- The optional enqueue tool atomically consumes a single operator-created grant for the exact principal and validated key. A client cannot approve a write by setting an input flag. The example queues jobs without executing arbitrary commands. Keep grants inaccessible to agents and use a dedicated approval system in production.
- Images run without root privileges. An optional BuildKit secret can supply an enterprise CA bundle during installation. The image does not embed credentials or disable certificate verification.

## Verification

Run `node generator.test.js` from this directory with Node 24 and Bash. Four tests passed, including static consistency checks for all 2,700 valid wizard combinations. These are generation checks, not 2,700 live servers.

Ten representative exports installed independently with npm or pip, compiled or started, connected to official clients and negotiated 2026-07-28. Run `npm test` or `python test.py` after following the generated README. Each row below passed in both languages.

| Pattern | Deployment | Configuration | Live checks |
|---|---|---|---|
| Pure logic | Local stdio | Small hybrid, stateful | Structured lookup, invalid input, prompt, resource, grant denial, approval and replay denial |
| Database | Enterprise HTTP | Large hybrid, stateful | Temporary SQLite data, internal scope, output and workflow sequence, queue controls |
| REST | Remote HTTP | Medium hybrid, stateful | Missing upstream configuration fails closed, resource errors, queue controls |
| Librarian | Local stdio | Large data-only | Prompt and demo resource, no registered tools |
| Executor | Local stdio | Small action-only, stateless | Preview tool, invalid input, no registered resources or writes |

Additional verification included both REST adapters against a local HTTPS fixture with a test CA, including rejection of invalid upstream output. Both local pure-logic Docker images were built with a temporary trusted CA bundle and tested over stdio with networking disabled. Both returned the structured value DEMO to the TypeScript client. Chromium at 375 and 1440 pixels completed the wizard and exercised the file list, diagram, Bash view, ZIP download and restart with locally cached frontend libraries.

## Limits

Testing used Linux, Node 24, Python 3.12, disposable signing keys, loopback HTTP and an isolated SQLite database. No external identity provider, production proxy, live enterprise service, real client GUI, hosted connector or production deployment was used. The official SDK clients served as the Inspector equivalent. No load or cancellation stress tests were performed. Only local pure-logic images were container-tested. Workflow state resets on restart or eviction. The bundled adapters assume all readers can access the same records. Add tenant-specific authorization, audited durable state and secret rotation before serving private multi-tenant data. Lock transitive dependencies and review base image digests for each release.

## Official references

- [MCP 2026-07-28 specification](https://modelcontextprotocol.io/specification/2026-07-28), [changes](https://modelcontextprotocol.io/specification/2026-07-28/changelog), [versioning](https://modelcontextprotocol.io/specification/2026-07-28/basic/versioning), [tools](https://modelcontextprotocol.io/specification/2026-07-28/server/tools), [Streamable HTTP](https://modelcontextprotocol.io/specification/2026-07-28/basic/transports/streamable-http) and [authorization](https://modelcontextprotocol.io/specification/2026-07-28/basic/authorization)
- [TypeScript SDK](https://github.com/modelcontextprotocol/typescript-sdk), [v2.6.0 release](https://github.com/modelcontextprotocol/typescript-sdk/releases/tag/v2.6.0), [migration](https://ts.sdk.modelcontextprotocol.io/v2/migration/upgrade-to-v2), [server](https://www.npmjs.com/package/@modelcontextprotocol/server), [client](https://www.npmjs.com/package/@modelcontextprotocol/client) and [Node adapter](https://www.npmjs.com/package/@modelcontextprotocol/node)
- [Python SDK](https://github.com/modelcontextprotocol/python-sdk), [v2.4.1 release](https://github.com/modelcontextprotocol/python-sdk/releases/tag/v2.4.1), [PyPI](https://pypi.org/project/mcp/2.4.1/) and [migration guide](https://py.sdk.modelcontextprotocol.io/migration/)
- [Claude Code](https://code.claude.com/docs/en/mcp), [Claude Desktop local](https://modelcontextprotocol.io/docs/develop/connect-local-servers), [remote connectors](https://modelcontextprotocol.io/docs/develop/connect-remote-servers), [VS Code](https://code.visualstudio.com/docs/copilot/reference/mcp-configuration) and [Codex](https://developers.openai.com/codex/mcp)
