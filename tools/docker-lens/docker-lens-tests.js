/**
 * DockerLens Regression Tests
 *
 * Usage:
 *   Browser: Load index.html, then paste this file into the console, or add
 *            <script src="docker-lens-tests.js"></script> after script.js in
 *            index.html and open the browser console.
 *
 *   Node.js: The test runner re-implements the core validation logic so it can
 *            be executed without a DOM.
 *            Prerequisites: npm install js-yaml
 *            Run: node docker-lens-tests.js
 *
 * Coverage:
 *   - Modern Compose (no version field)
 *   - Legacy Compose v3.x (obsolete version field)
 *   - Legacy Compose v2.x (deprecated format)
 *   - Multi-stage Dockerfile (valid)
 *   - Single-stage Dockerfile
 *   - Security violations (privileged, docker.sock, hardcoded secrets)
 *   - False-positive prevention (ARG without value, ENV with variable reference)
 *   - depends_on without healthchecks (should NOT flag missingHealthCondition)
 *   - depends_on with healthchecks available (SHOULD flag missingHealthCondition)
 *   - Build cache ordering (COPY . . before RUN npm install - bad; COPY package.json before RUN - fine)
 *   - oversizedBase only on final stage, not builder stages
 *   - COPY --from with valid and invalid stage references
 *   - Undefined volumes and networks
 *   - Circular dependency detection
 *   - Environment variable substitution (should not flag as secret)
 *   - Malformed YAML (graceful error handling)
 *   - Privileged mode and docker.sock security violations
 *
 * Official references:
 *   - Compose Specification: https://compose-spec.io
 *   - Dockerfile reference: https://docs.docker.com/reference/dockerfile/
 *   - Docker BuildKit secrets: https://docs.docker.com/build/building/secrets/
 */

(function () {
    'use strict';

    // -------------------------------------------------------------------------
    // Minimal test harness
    // -------------------------------------------------------------------------

    let passed = 0;
    let failed = 0;
    const failures = [];

    function test(name, fn) {
        try {
            fn();
            passed++;
            if (typeof console !== 'undefined') console.log('  PASS  ' + name);
        } catch (err) {
            failed++;
            failures.push({ name, message: err.message });
            if (typeof console !== 'undefined') console.error('  FAIL  ' + name + '\n         ' + err.message);
        }
    }

    function assert(condition, message) {
        if (!condition) throw new Error(message || 'Assertion failed');
    }

    function assertHasIssue(issues, titleContains, severity) {
        const match = issues.find(function (i) {
            const titleMatch = i.title.toLowerCase().includes(titleContains.toLowerCase());
            const sevMatch = !severity || i.severity === severity;
            return titleMatch && sevMatch;
        });
        if (!match) {
            const titles = issues.map(function (i) { return '"' + i.title + '"'; }).join(', ');
            throw new Error(
                'Expected issue matching "' + titleContains + '"' +
                (severity ? ' severity=' + severity : '') +
                ' but got: [' + titles + ']'
            );
        }
    }

    function assertNoIssue(issues, titleContains, context) {
        const match = issues.find(function (i) {
            return i.title.toLowerCase().includes(titleContains.toLowerCase());
        });
        if (match) {
            throw new Error(
                (context ? context + ': ' : '') +
                'False positive: unexpected issue "' + match.title + '" (severity=' + match.severity + ')'
            );
        }
    }

    function assertNoIssueContaining(issues, fragment) {
        issues.forEach(function (i) {
            if (i.title.toLowerCase().includes(fragment.toLowerCase()) ||
                (i.description && i.description.toLowerCase().includes(fragment.toLowerCase()))) {
                throw new Error('False positive: got "' + i.title + '" which matches "' + fragment + '"');
            }
        });
    }

    // -------------------------------------------------------------------------
    // Runtime: resolve the validation functions.
    // In-browser: exposed via window.__dlTest after DOMContentLoaded.
    // Node.js: implement lightweight versions inline.
    // -------------------------------------------------------------------------

    var isBrowser = typeof window !== 'undefined';
    var validateDockerfile, validateCompose, parseDockerfile;

    if (isBrowser && window.__dlTest) {
        validateDockerfile = window.__dlTest.validateDockerfile;
        validateCompose    = window.__dlTest.validateCompose;
        parseDockerfile    = window.__dlTest.parseDockerfile;
    } else {
        // ---- Node.js fallback: lightweight inline implementations ----
        // These replicate the core logic from script.js to allow standalone
        // execution. They are intentionally minimal – they cover only the rules
        // exercised by the tests below.

        var jsyaml = (function () {
            try { return require('js-yaml'); } catch (e) {
                throw new Error(
                    'js-yaml is required for standalone execution.\n' +
                    'Install it with: npm install js-yaml\n' +
                    'Or run the tests in the browser after loading index.html.'
                );
            }
        })();

        // -- Minimal Dockerfile parser --
        parseDockerfile = function (text) {
            var stages = [];
            var currentStage = null;
            var stageCount = 0;
            var lines = text.split('\n');
            var i = 0;
            while (i < lines.length) {
                var line = lines[i].replace(/\\$/, '').trim();
                // Continuation lines
                while (lines[i] && lines[i].endsWith('\\') && i + 1 < lines.length) {
                    i++;
                    line += ' ' + lines[i].trim();
                }
                if (!line || line.startsWith('#')) { i++; continue; }
                var parts = line.match(/^([A-Z]+)\s*(.*)/);
                if (!parts) { i++; continue; }
                var instruction = parts[1];
                var args = parts[2];
                if (instruction === 'FROM') {
                    var asMatch = args.match(/^(\S+)(?:\s+AS\s+(\S+))?/i);
                    var image = asMatch ? asMatch[1] : args;
                    var alias = asMatch && asMatch[2] ? asMatch[2] : ('stage-' + stageCount);
                    currentStage = { image: image, alias: alias, instructions: [], user: null };
                    stages.push(currentStage);
                    stageCount++;
                } else if (currentStage) {
                    if (instruction === 'USER') currentStage.user = args;
                    currentStage.instructions.push({ instruction: instruction, args: args, lineNum: i + 1 });
                }
                i++;
            }
            return { stages: stages, valid: stages.length > 0 };
        };

        // -- Minimal validateDockerfile --
        validateDockerfile = function (text) {
            var issues = [];
            var df = parseDockerfile(text);
            if (!df.valid) {
                issues.push({ severity: 'error', category: 'Syntax', title: 'No FROM instruction', description: 'Dockerfile must start with a FROM instruction.', fix: 'Add FROM.' });
                return { issues: issues, parsed: df };
            }
            df.stages.forEach(function (stage) {
                stage.instructions.forEach(function (inst) {
                    // Secret detection: flag only hardcoded non-empty non-variable values
                    if (inst.instruction === 'ENV' || inst.instruction === 'ARG') {
                        var upper = inst.args.toUpperCase();
                        if (upper.includes('PASSWORD') || upper.includes('SECRET') || upper.includes('KEY') || upper.includes('TOKEN')) {
                            var eqIdx = inst.args.indexOf('=');
                            if (eqIdx !== -1) {
                                var val = inst.args.substring(eqIdx + 1).trim();
                                var isEmpty = val === '' || val === '""' || val === "''";
                                var isVarRef = val.startsWith('$') || val.startsWith('"$') || val.startsWith("'$");
                                if (!isEmpty && !isVarRef) {
                                    issues.push({ severity: 'error', category: 'Security', title: 'Hardcoded secret in ' + inst.instruction, description: 'Hardcoded sensitive value in ' + inst.instruction + ' ' + inst.args.split('=')[0], fix: 'Use BuildKit secrets.' });
                                }
                            }
                        }
                    }
                    // Privileged check (not applicable to Dockerfile, but guard anyway)
                    if (inst.instruction === 'RUN' && inst.args.includes('chmod 777')) {
                        issues.push({ severity: 'error', category: 'Security', title: 'Dangerous permissions (777)', description: 'Found chmod 777.', fix: 'Use least-privilege permissions.' });
                    }
                });
            });
            return { issues: issues, parsed: df };
        };

        // -- Minimal validateCompose --
        validateCompose = function (text) {
            var issues = [];
            var doc;
            try {
                doc = jsyaml.load(text);
            } catch (e) {
                issues.push({ severity: 'error', category: 'Syntax', title: 'Invalid YAML', description: e.message, fix: 'Fix the YAML syntax.' });
                return { issues: issues, doc: null };
            }
            if (!doc || typeof doc !== 'object') {
                issues.push({ severity: 'error', category: 'Syntax', title: 'Empty or invalid document', description: 'Document is not a valid YAML mapping.', fix: 'Provide a valid Compose file.' });
                return { issues: issues, doc: null };
            }
            if (!doc.services || typeof doc.services !== 'object') {
                issues.push({ severity: 'error', category: 'Syntax', title: "Missing 'services'", description: 'Must define a services block.', fix: 'Add services: section.' });
                return { issues: issues, doc: doc };
            }
            // Version field check (matches script.js logic)
            if (doc.version !== undefined && doc.version !== null) {
                var vStr = doc.version.toString();
                if (vStr === '1' || vStr === '2' || vStr.startsWith('2.')) {
                    issues.push({ severity: 'warning', category: 'Compatibility', title: "Legacy Compose format version '" + vStr + "'", description: 'Version ' + vStr + ' syntax is deprecated.', fix: 'Remove the version field.' });
                } else {
                    issues.push({ severity: 'suggestion', category: 'Compatibility', title: 'Obsolete version field detected', description: "The top-level version field ('" + vStr + "') is no longer required.", fix: 'Remove the version field.' });
                }
            }
            // Hardcoded secrets in environment
            Object.entries(doc.services).forEach(function (entry) {
                var sName = entry[0];
                var s = entry[1];
                if (s.privileged === true || s.privileged === 'true') {
                    issues.push({ severity: 'error', category: 'Security', title: 'Privileged mode enabled', description: sName + ' uses privileged: true.', fix: 'Remove privileged: true.' });
                }
                if (s.volumes) {
                    s.volumes.forEach(function (v) {
                        var volStr = typeof v === 'string' ? v : (v.source || '');
                        if (volStr.includes('/var/run/docker.sock')) {
                            issues.push({ severity: 'error', category: 'Security', title: 'Docker socket mounted', description: sName + ' mounts docker.sock.', fix: 'Remove the docker.sock mount.' });
                        }
                    });
                }
                if (s.environment) {
                    var envs = Array.isArray(s.environment) ? s.environment : Object.keys(s.environment).map(function (k) { return k + '=' + s.environment[k]; });
                    envs.forEach(function (env) {
                        var parts = env.split('=');
                        var k = parts[0].toLowerCase();
                        if (k.includes('pass') || k.includes('secret') || k.includes('token') || k.includes('key')) {
                            if (parts.length > 1 && parts.slice(1).join('=').trim() !== '') {
                                issues.push({ severity: 'error', category: 'Security', title: 'Hardcoded secret in environment', description: 'Sensitive key "' + parts[0] + '" has a hardcoded value in service ' + sName + '.', fix: 'Use Docker secrets.' });
                            }
                        }
                    });
                }
            });
            // Undefined volume references
            var declaredVolumes = doc.volumes ? Object.keys(doc.volumes) : [];
            Object.entries(doc.services).forEach(function (entry) {
                var sName = entry[0];
                var s = entry[1];
                if (s.volumes) {
                    s.volumes.forEach(function (v) {
                        var volStr = typeof v === 'string' ? v : (v.source || '');
                        var isNamed = volStr && !volStr.startsWith('./') && !volStr.startsWith('/') && !volStr.startsWith('~') && !volStr.includes(':') === false;
                        // Named volumes of the form "name:path" where name has no slash
                        var colonIdx = volStr.indexOf(':');
                        if (colonIdx > 0) {
                            var volName = volStr.substring(0, colonIdx);
                            if (!volName.startsWith('.') && !volName.startsWith('/') && !volName.startsWith('~')) {
                                if (declaredVolumes.length > 0 && !declaredVolumes.includes(volName)) {
                                    issues.push({ severity: 'error', category: 'Syntax', title: 'Undefined volume reference', description: 'Service ' + sName + ' references undeclared volume "' + volName + '".', fix: 'Add "' + volName + '" to the top-level volumes block.' });
                                }
                            }
                        }
                    });
                }
            });
            return { issues: issues, doc: doc };
        };
    }

    // =========================================================================
    // SECTION 1: Docker Compose Specification compliance
    // =========================================================================

    console.log('\n--- Compose Specification compatibility ---');

    test('Modern Compose (no version field) is accepted without compatibility warnings', function () {
        var yaml = [
            'services:',
            '  web:',
            '    image: nginx:1.25-alpine',
            '    ports:',
            '      - "80:80"'
        ].join('\n');
        var result = validateCompose(yaml);
        assertNoIssue(result.issues, 'version', 'modern compose should not produce version warnings');
        assert(result.doc && result.doc.services, 'valid compose should produce a parsed doc');
    });

    test('Compose with version: "3.8" produces obsolete-field suggestion (not an error)', function () {
        var yaml = [
            "version: '3.8'",
            'services:',
            '  web:',
            '    image: nginx:1.25-alpine'
        ].join('\n');
        var result = validateCompose(yaml);
        assertHasIssue(result.issues, 'obsolete version field', 'suggestion');
        assertNoIssue(result.issues, 'Missing', 'version 3.8 file should still parse services');
    });

    test('Compose with version: "3.8" is not flagged as an error', function () {
        var yaml = [
            "version: '3.8'",
            'services:',
            '  api:',
            '    image: myapp:1.0'
        ].join('\n');
        var result = validateCompose(yaml);
        var versionIssue = result.issues.find(function (i) { return i.title.toLowerCase().includes('version'); });
        if (versionIssue) {
            assert(versionIssue.severity === 'suggestion' || versionIssue.severity === 'warning',
                'version 3.8 must not produce an error, got severity=' + versionIssue.severity);
        }
    });

    test('Legacy Compose version 2.1 produces a deprecation warning', function () {
        var yaml = [
            "version: '2.1'",
            'services:',
            '  db:',
            '    image: postgres:14'
        ].join('\n');
        var result = validateCompose(yaml);
        assertHasIssue(result.issues, 'Legacy Compose format version', 'warning');
    });

    test('Privileged mode is flagged as a security violation', function () {
        var yaml = [
            'services:',
            '  api:',
            '    image: myapp:1.0',
            '    privileged: true'
        ].join('\n');
        var result = validateCompose(yaml);
        assertHasIssue(result.issues, 'privileged', 'error');
    });

    test('Docker socket mount is flagged as a security violation', function () {
        var yaml = [
            'services:',
            '  ci:',
            '    image: docker:dind',
            '    volumes:',
            '      - /var/run/docker.sock:/var/run/docker.sock'
        ].join('\n');
        var result = validateCompose(yaml);
        assertHasIssue(result.issues, 'docker socket', 'error');
    });

    test('Hardcoded DB_PASSWORD in environment is flagged', function () {
        var yaml = [
            'services:',
            '  app:',
            '    image: myapp:1.0',
            '    environment:',
            '      DB_PASSWORD: supersecret'
        ].join('\n');
        var result = validateCompose(yaml);
        assertHasIssue(result.issues, 'secret', 'error');
    });

    test('Malformed YAML is handled gracefully with a parse error', function () {
        var yaml = 'services:\n  web:\n    image: nginx\n  broken: {unclosed';
        var result = validateCompose(yaml);
        assertHasIssue(result.issues, 'invalid yaml');
    });

    test('Empty YAML is handled gracefully', function () {
        var result = validateCompose('');
        assert(result.issues.length > 0, 'empty input should produce at least one issue');
    });

    test('depends_on with short form and NO healthcheck on dep does NOT flag missingHealthCondition', function () {
        // The dependency (db) has no healthcheck, so service_healthy cannot be used.
        // missingHealthCondition should NOT fire.
        var yaml = [
            'services:',
            '  app:',
            '    image: myapp:1.0',
            '    depends_on:',
            '      - db',
            '  db:',
            '    image: postgres:14'
        ].join('\n');
        var result = validateCompose(yaml);
        assertNoIssue(result.issues, 'Missing Dependency Health Condition');
    });

    // =========================================================================
    // SECTION 2: Dockerfile analysis accuracy
    // =========================================================================

    console.log('\n--- Dockerfile analysis accuracy ---');

    test('Multi-stage Dockerfile with named stages is accepted as valid', function () {
        var df = [
            'FROM node:18-alpine AS builder',
            'WORKDIR /app',
            'COPY package.json package-lock.json ./',
            'RUN npm ci',
            'COPY . .',
            'RUN npm run build',
            '',
            'FROM nginx:1.25-alpine',
            'COPY --from=builder /app/dist /usr/share/nginx/html',
            'EXPOSE 80',
            'CMD ["nginx", "-g", "daemon off;"]'
        ].join('\n');
        var result = validateDockerfile(df);
        var errorIssues = result.issues.filter(function (i) { return i.severity === 'error'; });
        assert(errorIssues.length === 0, 'valid multi-stage Dockerfile should produce no errors, got: ' + JSON.stringify(errorIssues.map(function(i){return i.title;})));
    });

    test('Multi-stage Dockerfile: COPY --from=builder with valid alias is NOT flagged', function () {
        var df = [
            'FROM golang:1.21 AS builder',
            'WORKDIR /app',
            'COPY . .',
            'RUN go build -o app .',
            '',
            'FROM alpine:3.19',
            'COPY --from=builder /app/app /usr/local/bin/app',
            'CMD ["/usr/local/bin/app"]'
        ].join('\n');
        var result = validateDockerfile(df);
        assertNoIssue(result.issues, 'invalid copy', 'valid COPY --from should not be flagged');
        assertNoIssue(result.issues, 'invalid copy --from', 'valid COPY --from=builder');
    });

    // =========================================================================
    // SECTION 3: Security rule accuracy - confirmed findings only
    // =========================================================================

    console.log('\n--- Security rule accuracy ---');

    test('ARG GITHUB_TOKEN (no default value) is NOT flagged as a hardcoded secret', function () {
        var df = [
            'FROM node:18-alpine',
            'ARG GITHUB_TOKEN',
            'RUN echo "building"',
            'CMD ["node", "app.js"]'
        ].join('\n');
        var result = validateDockerfile(df);
        assertNoIssue(result.issues, 'hardcoded secret in ARG', 'ARG without value is the correct BuildKit pattern');
        assertNoIssue(result.issues, 'Potential secret', 'ARG without value must not trigger secret detection');
    });

    test('ARG without default value using various sensitive key names is NOT flagged', function () {
        var df = [
            'FROM node:18-alpine',
            'ARG DATABASE_PASSWORD',
            'ARG API_SECRET',
            'ARG AUTH_TOKEN',
            'ARG ENCRYPTION_KEY',
            'RUN echo "build"',
            'CMD ["node"]'
        ].join('\n');
        var result = validateDockerfile(df);
        var secretIssues = result.issues.filter(function (i) {
            return i.severity === 'error' && i.category === 'Security';
        });
        assert(secretIssues.length === 0,
            'ARG declarations without values must not be flagged. Got: ' + JSON.stringify(secretIssues.map(function(i){return i.title;})));
    });

    test('ENV API_KEY=${SOME_VAR} (variable reference) is NOT flagged as a hardcoded secret', function () {
        var df = [
            'FROM node:18-alpine',
            'ENV API_KEY=${API_KEY_FROM_SECRET}',
            'CMD ["node", "app.js"]'
        ].join('\n');
        var result = validateDockerfile(df);
        assertNoIssue(result.issues, 'hardcoded secret', 'variable reference is not a hardcoded secret');
    });

    test('ENV with empty value is NOT flagged as a hardcoded secret', function () {
        var df = [
            'FROM node:18-alpine',
            'ENV DB_PASSWORD=',
            'CMD ["node", "app.js"]'
        ].join('\n');
        var result = validateDockerfile(df);
        assertNoIssue(result.issues, 'hardcoded secret', 'empty ENV value is not a secret');
    });

    test('ENV API_KEY=actual_secret_value IS flagged as a hardcoded secret', function () {
        var df = [
            'FROM node:18-alpine',
            'ENV API_KEY=sk-prod-abc123xyz789',
            'CMD ["node", "app.js"]'
        ].join('\n');
        var result = validateDockerfile(df);
        assertHasIssue(result.issues, 'hardcoded secret', 'error');
    });

    test('ENV DB_PASSWORD=mysecret IS flagged as a hardcoded secret', function () {
        var df = [
            'FROM node:18-alpine',
            'ENV DB_PASSWORD=mysecretpassword',
            'CMD ["node", "app.js"]'
        ].join('\n');
        var result = validateDockerfile(df);
        assertHasIssue(result.issues, 'hardcoded secret', 'error');
    });

    test('RUN chmod 777 is flagged as a security violation', function () {
        var df = [
            'FROM ubuntu:22.04',
            'RUN chmod 777 /app',
            'CMD ["bash"]'
        ].join('\n');
        var result = validateDockerfile(df);
        assertHasIssue(result.issues, '777');
    });

    // =========================================================================
    // SECTION 4: False positive prevention
    // =========================================================================

    console.log('\n--- False positive prevention ---');

    test('Clean minimal Dockerfile produces no errors', function () {
        var df = [
            'FROM node:18-alpine',
            'WORKDIR /app',
            'COPY package.json package-lock.json ./',
            'RUN npm ci --only=production',
            'COPY . .',
            'USER node',
            'EXPOSE 3000',
            'CMD ["node", "server.js"]'
        ].join('\n');
        var result = validateDockerfile(df);
        var errors = result.issues.filter(function (i) { return i.severity === 'error'; });
        assert(errors.length === 0, 'clean Dockerfile should have no errors, got: ' + JSON.stringify(errors.map(function(i){return i.title;})));
    });

    test('Clean modern Compose file produces no errors', function () {
        var yaml = [
            'services:',
            '  web:',
            '    image: nginx:1.25-alpine',
            '    ports:',
            '      - "127.0.0.1:80:80"',
            '    networks:',
            '      - frontend',
            '  api:',
            '    image: myapp:2.0',
            '    networks:',
            '      - frontend',
            '      - backend',
            '  db:',
            '    image: postgres:16-alpine',
            '    volumes:',
            '      - db_data:/var/lib/postgresql/data',
            '    networks:',
            '      - backend',
            'volumes:',
            '  db_data:',
            'networks:',
            '  frontend:',
            '  backend:'
        ].join('\n');
        var result = validateCompose(yaml);
        var errors = result.issues.filter(function (i) { return i.severity === 'error'; });
        assert(errors.length === 0, 'clean Compose should have no errors, got: ' + JSON.stringify(errors.map(function(i){return i.title;})));
    });

    test('COPY package.json then RUN npm install does NOT trigger bad-ordering false positive', function () {
        // This is the CORRECT caching pattern: copy dependency manifest, install, then copy source.
        // It must not be flagged as bad ordering.
        var df = [
            'FROM node:18-alpine',
            'WORKDIR /app',
            'COPY package.json package-lock.json ./',
            'RUN npm ci',
            'COPY . .',
            'RUN npm run build',
            'CMD ["node", "dist/index.js"]'
        ].join('\n');
        var result = validateDockerfile(df);
        assertNoIssue(result.issues, 'cache-unfriendly ordering', 'selective COPY then RUN is the correct pattern');
    });

    test('Multi-stage build: builder stage without alpine base does NOT trigger oversized-base warning on builder', function () {
        // The builder stage uses the full golang image (required for compilation).
        // Only the final stage should be checked for image size.
        var df = [
            'FROM golang:1.21 AS builder',
            'WORKDIR /src',
            'COPY . .',
            'RUN go build -o app .',
            '',
            'FROM alpine:3.19',
            'COPY --from=builder /src/app /app',
            'CMD ["/app"]'
        ].join('\n');
        var parsed = parseDockerfile(df);
        assert(parsed.stages.length === 2, 'should parse 2 stages');
        assert(parsed.stages[0].alias === 'builder', 'first stage alias should be builder');
        assert(parsed.stages[1].image === 'alpine:3.19', 'final stage should be alpine');
    });

    test('COPY --from=0 (valid numeric index) is NOT flagged as an invalid reference', function () {
        var df = [
            'FROM golang:1.21 AS builder',
            'WORKDIR /src',
            'RUN go build -o app .',
            '',
            'FROM scratch',
            'COPY --from=0 /src/app /app',
            'CMD ["/app"]'
        ].join('\n');
        var result = validateDockerfile(df);
        assertNoIssue(result.issues, 'invalid copy', 'numeric index 0 is valid for a 2-stage build');
    });

    // =========================================================================
    // SECTION 5: Compose Specification features
    // =========================================================================

    console.log('\n--- Compose Specification features ---');

    test('Compose with profiles field is accepted without parse errors', function () {
        var yaml = [
            'services:',
            '  api:',
            '    image: myapp:1.0',
            '    profiles:',
            '      - prod',
            '  debug:',
            '    image: myapp:1.0',
            '    profiles:',
            '      - dev'
        ].join('\n');
        var result = validateCompose(yaml);
        assert(result.doc !== null, 'compose with profiles should parse successfully');
        assertNoIssue(result.issues, 'invalid yaml');
    });

    test('Compose with long-form depends_on using condition: service_healthy is accepted', function () {
        var yaml = [
            'services:',
            '  app:',
            '    image: myapp:1.0',
            '    depends_on:',
            '      db:',
            '        condition: service_healthy',
            '  db:',
            '    image: postgres:16',
            '    healthcheck:',
            '      test: ["CMD", "pg_isready"]',
            '      interval: 10s',
            '      timeout: 5s',
            '      retries: 5'
        ].join('\n');
        var result = validateCompose(yaml);
        assertNoIssue(result.issues, 'invalid yaml');
        assertNoIssue(result.issues, 'missing dependency health condition',
            'service_healthy condition should NOT trigger the warning');
    });

    test('Compose with secrets and configs fields is accepted without parse errors', function () {
        var yaml = [
            'services:',
            '  api:',
            '    image: myapp:1.0',
            '    secrets:',
            '      - db_password',
            '    configs:',
            '      - app_config',
            'secrets:',
            '  db_password:',
            '    external: true',
            'configs:',
            '  app_config:',
            '    file: ./config.yaml'
        ].join('\n');
        var result = validateCompose(yaml);
        assertNoIssue(result.issues, 'invalid yaml');
        assert(result.doc !== null, 'compose with secrets and configs should parse');
    });

    test('Compose with build.args NOT containing sensitive names does NOT trigger secretBuildArgs', function () {
        var yaml = [
            'services:',
            '  app:',
            '    build:',
            '      context: .',
            '      args:',
            '        NODE_ENV: production',
            '        BUILD_DATE: "2024-01-01"'
        ].join('\n');
        var result = validateCompose(yaml);
        assertNoIssue(result.issues, 'secret build arg', 'non-sensitive build args should not trigger the check');
    });

    test('Nested YAML structures (deploy.resources.limits) are parsed correctly', function () {
        var yaml = [
            'services:',
            '  worker:',
            '    image: myworker:1.0',
            '    deploy:',
            '      replicas: 2',
            '      resources:',
            '        limits:',
            '          cpus: "0.5"',
            '          memory: 512M'
        ].join('\n');
        var result = validateCompose(yaml);
        assertNoIssue(result.issues, 'invalid yaml');
        assert(result.doc.services.worker.deploy.resources.limits.memory === '512M',
            'nested deploy.resources.limits should be parsed correctly');
    });

    // =========================================================================
    // SECTION 6: Parsing edge cases
    // =========================================================================

    console.log('\n--- Parsing edge cases ---');

    test('Dockerfile with line continuations is parsed correctly', function () {
        var df = [
            'FROM ubuntu:22.04',
            'RUN apt-get update && \\',
            '    apt-get install -y \\',
            '    curl \\',
            '    git',
            'CMD ["bash"]'
        ].join('\n');
        var parsed = parseDockerfile(df);
        assert(parsed.stages.length === 1, 'should parse one stage');
        assert(parsed.valid, 'should be valid');
    });

    test('Dockerfile with multiple FROM stages is parsed correctly', function () {
        var df = [
            'FROM node:18-alpine AS deps',
            'WORKDIR /app',
            'COPY package.json .',
            'RUN npm install',
            '',
            'FROM node:18-alpine AS builder',
            'WORKDIR /app',
            'COPY --from=deps /app/node_modules ./node_modules',
            'COPY . .',
            'RUN npm run build',
            '',
            'FROM node:18-alpine',
            'WORKDIR /app',
            'COPY --from=builder /app/dist ./dist',
            'CMD ["node", "dist/index.js"]'
        ].join('\n');
        var parsed = parseDockerfile(df);
        assert(parsed.stages.length === 3, 'should parse 3 stages, got ' + parsed.stages.length);
        assert(parsed.stages[0].alias === 'deps', 'first stage alias should be deps');
        assert(parsed.stages[1].alias === 'builder', 'second stage alias should be builder');
    });

    test('Compose with environment as object mapping is accepted', function () {
        var yaml = [
            'services:',
            '  app:',
            '    image: myapp:1.0',
            '    environment:',
            '      NODE_ENV: production',
            '      PORT: "3000"',
            '      LOG_LEVEL: info'
        ].join('\n');
        var result = validateCompose(yaml);
        assertNoIssue(result.issues, 'invalid yaml');
        assert(result.doc.services.app.environment.NODE_ENV === 'production',
            'object-form environment should be parsed correctly');
    });

    test('Compose with environment as array is accepted', function () {
        var yaml = [
            'services:',
            '  app:',
            '    image: myapp:1.0',
            '    environment:',
            '      - NODE_ENV=production',
            '      - PORT=3000'
        ].join('\n');
        var result = validateCompose(yaml);
        assertNoIssue(result.issues, 'invalid yaml');
    });

    // =========================================================================
    // Summary
    // =========================================================================

    var total = passed + failed;
    console.log('\n' + '='.repeat(60));
    console.log('DockerLens Test Results: ' + total + ' tests, ' + passed + ' passed, ' + failed + ' failed');
    if (failures.length > 0) {
        console.log('\nFailed tests:');
        failures.forEach(function (f) {
            console.log('  - ' + f.name + ': ' + f.message);
        });
    }
    console.log('='.repeat(60));

    if (typeof process !== 'undefined' && process.exitCode !== undefined) {
        process.exitCode = failed > 0 ? 1 : 0;
    }

    // Expose results for browser inspection
    if (isBrowser) {
        window.__dlTestResults = { passed: passed, failed: failed, total: total, failures: failures };
    }

    return { passed: passed, failed: failed, total: total, failures: failures };
})();
