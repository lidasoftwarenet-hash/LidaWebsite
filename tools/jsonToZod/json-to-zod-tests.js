/**
 * Regression tests for JSON to Zod Converter schema generation logic.
 *
 * These tests cover the core pure-JavaScript functions extracted from
 * json-to-zod-converter.html and verify correct string output for both
 * Zod v3 and Zod v4 targets.
 *
 * Run with: node tools/jsonToZod/json-to-zod-tests.js
 *
 * Note: These tests validate the generated schema strings without executing
 * them against Zod at runtime. To run the generated schemas against Zod:
 *   npm install zod          (for v4)
 *   npm install zod@3        (for v3)
 * and adapt the tests to import the library directly.
 */

// ============================================================
// Core functions — extracted from json-to-zod-converter.html
// ============================================================

function inferZodType(value, depth = 0) {
    if (value === null) {
        return 'z.null()';
    }

    const type = typeof value;

    switch (type) {
        case 'string':
            return 'z.string()';
        case 'number':
            return 'z.number()';
        case 'boolean':
            return 'z.boolean()';
        case 'undefined':
            return 'z.undefined()';
        case 'object':
            if (Array.isArray(value)) {
                return inferArrayType(value, depth);
            } else {
                return inferObjectType(value, depth);
            }
        default:
            return 'z.any()';
    }
}

function inferArrayType(arr, depth) {
    if (arr.length === 0) {
        return 'z.array(z.any())';
    }

    const types = arr.map(item => inferZodType(item, depth + 1));
    const uniqueTypes = [...new Set(types)];

    if (uniqueTypes.length === 1) {
        return `z.array(${uniqueTypes[0]})`;
    } else {
        return `z.array(z.union([${uniqueTypes.join(', ')}]))`;
    }
}

function inferObjectType(obj, depth) {
    const entries = Object.entries(obj);

    if (entries.length === 0) {
        return 'z.object({})';
    }

    const indent = '  '.repeat(depth + 1);
    const fields = entries.map(([key, value]) => {
        const zodType = inferZodType(value, depth + 1);
        const safeKey = /^[a-zA-Z_$][a-zA-Z0-9_$]*$/.test(key) ? key : `"${key}"`;
        return `${indent}${safeKey}: ${zodType}`;
    });

    return `z.object({\n${fields.join(',\n')}\n${'  '.repeat(depth)}})`;
}

function generateRefinements(obj, targetZodVersion) {
    const refinements = [];

    function analyzeValue(key, value, path = '') {
        const fullPath = path ? `${path}.${key}` : key;

        if (typeof value === 'string') {
            if (key.toLowerCase().includes('email') || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) {
                const emailSchema = targetZodVersion === '4' ? 'z.email()' : 'z.string().email()';
                refinements.push({
                    path: fullPath,
                    type: 'email',
                    code: `${key}: ${emailSchema}`,
                    description: 'Email validation'
                });
            }
            else if (key.toLowerCase().includes('url') || key.toLowerCase().includes('link') ||
                value.startsWith('http://') || value.startsWith('https://')) {
                const urlSchema = targetZodVersion === '4' ? 'z.url()' : 'z.string().url()';
                refinements.push({
                    path: fullPath,
                    type: 'url',
                    code: `${key}: ${urlSchema}`,
                    description: 'URL validation'
                });
            }
            else if (/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(value)) {
                const uuidSchema = targetZodVersion === '4' ? 'z.uuidv4()' : 'z.string().uuid()';
                refinements.push({
                    path: fullPath,
                    type: 'uuid',
                    code: `${key}: ${uuidSchema}`,
                    description: 'UUID validation'
                });
            }
            else if (key.toLowerCase().includes('date') || key.toLowerCase().includes('time') ||
                key.toLowerCase().includes('at') && !isNaN(Date.parse(value))) {
                const datetimeSchema = targetZodVersion === '4' ? 'z.iso.datetime()' : 'z.string().datetime()';
                refinements.push({
                    path: fullPath,
                    type: 'datetime',
                    code: `${key}: ${datetimeSchema}`,
                    description: 'ISO datetime validation'
                });
            }
            else if (key.toLowerCase().includes('password')) {
                refinements.push({
                    path: fullPath,
                    type: 'password',
                    code: `${key}: z.string().min(8).regex(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\\d)/)`,
                    description: 'Strong password (min 8 chars, uppercase, lowercase, number)'
                });
            }
            else if (value.length > 0) {
                refinements.push({
                    path: fullPath,
                    type: 'nonempty',
                    code: `${key}: z.string().min(1)`,
                    description: 'Non-empty string'
                });
            }
        }
        else if (typeof value === 'number') {
            if (value > 0 && (key.toLowerCase().includes('price') || key.toLowerCase().includes('amount') ||
                key.toLowerCase().includes('quantity') || key.toLowerCase().includes('count'))) {
                refinements.push({
                    path: fullPath,
                    type: 'positive',
                    code: `${key}: z.number().positive()`,
                    description: 'Positive number'
                });
            }
            else if (Number.isInteger(value) && (key.toLowerCase().includes('id') ||
                key.toLowerCase().includes('count') || key.toLowerCase().includes('age'))) {
                refinements.push({
                    path: fullPath,
                    type: 'int',
                    code: `${key}: z.number().int()`,
                    description: 'Integer validation'
                });
            }
            else if (key.toLowerCase() === 'age' && value >= 0 && value <= 150) {
                refinements.push({
                    path: fullPath,
                    type: 'age',
                    code: `${key}: z.number().int().min(0).max(150)`,
                    description: 'Age validation (0-150)'
                });
            }
            else if (key.toLowerCase().includes('port') && value >= 0 && value <= 65535) {
                refinements.push({
                    path: fullPath,
                    type: 'port',
                    code: `${key}: z.number().int().min(0).max(65535)`,
                    description: 'Port number (0-65535)'
                });
            }
            else if (key.toLowerCase().includes('percent') || key.toLowerCase().includes('rate')) {
                refinements.push({
                    path: fullPath,
                    type: 'percentage',
                    code: `${key}: z.number().min(0).max(100)`,
                    description: 'Percentage (0-100)'
                });
            }
        }
        else if (Array.isArray(value)) {
            if (value.length > 0) {
                refinements.push({
                    path: fullPath,
                    type: 'nonempty-array',
                    code: `${key}: z.array(...).nonempty()`,
                    description: 'Non-empty array'
                });
            }
        }
        else if (typeof value === 'object' && value !== null) {
            Object.entries(value).forEach(([k, v]) => analyzeValue(k, v, fullPath));
        }
    }

    Object.entries(obj).forEach(([key, value]) => analyzeValue(key, value));

    const refinementsZodImport = targetZodVersion === '4'
        ? `import * as z from 'zod'; // Zod v4`
        : `import { z } from 'zod'; // Zod v3`;
    let code = `${refinementsZodImport}\n\n`;

    if (refinements.length === 0) {
        code += `// No specific refinements detected.\n`;
    } else {
        code += `export const refinedSchema = z.object({\n`;
        const grouped = {};
        refinements.forEach(r => {
            const topLevel = r.path.split('.')[0];
            if (!grouped[topLevel]) grouped[topLevel] = [];
            grouped[topLevel].push(r);
        });

        Object.entries(grouped).forEach(([key, refs], idx) => {
            code += `  // ${refs.map(r => r.description).join(', ')}\n`;
            code += `  ${refs[0].code}`;
            if (idx < Object.keys(grouped).length - 1) code += ',';
            code += '\n';
        });

        code += `});\n`;
    }

    return code;
}

function generateTypeScriptType(obj, typeName = 'MyType') {
    function inferTsType(value) {
        if (value === null) return 'null';
        const type = typeof value;

        switch (type) {
            case 'string': return 'string';
            case 'number': return 'number';
            case 'boolean': return 'boolean';
            case 'undefined': return 'undefined';
            case 'object':
                if (Array.isArray(value)) {
                    if (value.length === 0) return 'any[]';
                    const types = [...new Set(value.map(inferTsType))];
                    return types.length === 1 ? `${types[0]}[]` : `(${types.join(' | ')})[]`;
                } else {
                    const entries = Object.entries(value);
                    if (entries.length === 0) return '{}';
                    const fields = entries.map(([k, v]) => {
                        const safeKey = /^[a-zA-Z_$][a-zA-Z0-9_$]*$/.test(k) ? k : `"${k}"`;
                        return `  ${safeKey}: ${inferTsType(v)}`;
                    });
                    return `{\n${fields.join(';\n')};\n}`;
                }
            default: return 'any';
        }
    }

    const tsType = inferTsType(obj);
    return `export type ${typeName} = ${tsType};`;
}

// ============================================================
// Minimal test framework
// ============================================================

let passed = 0;
let failed = 0;

function assert(description, actual, expected) {
    if (actual === expected) {
        console.log(`  ✓ ${description}`);
        passed++;
    } else {
        console.log(`  ✗ ${description}`);
        console.log(`      expected: ${JSON.stringify(expected)}`);
        console.log(`      actual:   ${JSON.stringify(actual)}`);
        failed++;
    }
}

function assertContains(description, actual, substring) {
    if (typeof actual === 'string' && actual.includes(substring)) {
        console.log(`  ✓ ${description}`);
        passed++;
    } else {
        console.log(`  ✗ ${description}`);
        console.log(`      expected to contain: ${JSON.stringify(substring)}`);
        console.log(`      actual (first 120): ${JSON.stringify(actual.substring(0, 120))}`);
        failed++;
    }
}

function assertNotContains(description, actual, substring) {
    if (typeof actual === 'string' && !actual.includes(substring)) {
        console.log(`  ✓ ${description}`);
        passed++;
    } else {
        console.log(`  ✗ ${description}`);
        console.log(`      expected NOT to contain: ${JSON.stringify(substring)}`);
        console.log(`      actual (first 120): ${JSON.stringify(actual.substring(0, 120))}`);
        failed++;
    }
}

// ============================================================
// Tests
// ============================================================

console.log('JSON to Zod Converter — Regression Tests');
console.log('='.repeat(50));

// --- Primitive type inference ---
console.log('\nPrimitive type inference:');
assert('string value → z.string()', inferZodType('hello'), 'z.string()');
assert('integer value → z.number()', inferZodType(42), 'z.number()');
assert('float value → z.number()', inferZodType(3.14), 'z.number()');
assert('boolean true → z.boolean()', inferZodType(true), 'z.boolean()');
assert('boolean false → z.boolean()', inferZodType(false), 'z.boolean()');
assert('null value → z.null()', inferZodType(null), 'z.null()');
assert('undefined value → z.undefined()', inferZodType(undefined), 'z.undefined()');

// --- Array type inference ---
console.log('\nArray type inference:');
assert('empty array → z.array(z.any())', inferZodType([]), 'z.array(z.any())');
assert('string array → z.array(z.string())', inferZodType(['a', 'b', 'c']), 'z.array(z.string())');
assert('number array → z.array(z.number())', inferZodType([1, 2, 3]), 'z.array(z.number())');
assert('boolean array → z.array(z.boolean())', inferZodType([true, false, true]), 'z.array(z.boolean())');
assertContains('mixed string/number array uses z.union', inferZodType([1, 'two']), 'z.union');
assertContains('mixed array with null includes z.null()', inferZodType([1, null]), 'z.null()');
assertContains('mixed array with null includes z.number()', inferZodType([1, null]), 'z.number()');
assert('single-element array deduplicates types', inferZodType(['only-strings']), 'z.array(z.string())');

// --- Object type inference ---
console.log('\nObject type inference:');
assert('empty object → z.object({})', inferZodType({}), 'z.object({})');
assertContains('flat object with string field uses z.string()', inferZodType({ name: 'Alice' }), 'z.string()');
assertContains('flat object with number field uses z.number()', inferZodType({ age: 25 }), 'z.number()');
assertContains('flat object with boolean field uses z.boolean()', inferZodType({ active: true }), 'z.boolean()');
assertContains('flat object with null field uses z.null()', inferZodType({ data: null }), 'z.null()');
assertContains('nested object uses z.object', inferZodType({ address: { city: 'NY' } }), 'z.object');
assertContains('deeply nested object reaches z.string()', inferZodType({ a: { b: { c: 'deep' } } }), 'z.string()');

// --- Null values ---
console.log('\nNull value handling:');
assert('top-level null → z.null()', inferZodType(null), 'z.null()');
assertContains('object field with null value uses z.null()', inferZodType({ value: null }), 'z.null()');
assertContains('array containing null includes z.null()', inferZodType([null, 'text']), 'z.null()');
assertContains('array of only nulls → z.array(z.null())', inferZodType([null, null]), 'z.null()');

// --- Special characters in property names ---
console.log('\nSpecial characters in property names:');
assertContains('key with hyphen gets quoted', inferZodType({ 'my-key': 'value' }), '"my-key"');
assertContains('key with space gets quoted', inferZodType({ 'my key': 'value' }), '"my key"');
assertContains('key starting with digit gets quoted', inferZodType({ '1invalid': 'value' }), '"1invalid"');
assertContains('valid camelCase key is not quoted', inferZodType({ myKey: 'value' }), 'myKey:');
assertContains('valid _underscore key is not quoted', inferZodType({ _private: 'value' }), '_private:');
assertNotContains('valid identifier does not get extra quotes', inferZodType({ normalKey: 'value' }), '"normalKey"');

// --- Mixed-type arrays ---
console.log('\nMixed-type arrays:');
const mixedArray = inferZodType([1, 'two', true, null]);
assertContains('4-way mixed array contains z.union', mixedArray, 'z.union');
assertContains('4-way mixed array contains z.number()', mixedArray, 'z.number()');
assertContains('4-way mixed array contains z.string()', mixedArray, 'z.string()');
assertContains('4-way mixed array contains z.boolean()', mixedArray, 'z.boolean()');
assertContains('4-way mixed array contains z.null()', mixedArray, 'z.null()');

// --- Array of objects ---
console.log('\nArray of objects:');
const arrayOfObjects = inferZodType([{ id: 1, name: 'Alice' }, { id: 2, name: 'Bob' }]);
assertContains('array of identical objects uses z.array', arrayOfObjects, 'z.array');
assertContains('array of identical objects uses z.object', arrayOfObjects, 'z.object');

// --- Zod v4 refinements ---
console.log('\nZod v4 refinement syntax:');

const emailV4 = generateRefinements({ email: 'user@example.com' }, '4');
assertContains('v4: email key → z.email()', emailV4, 'z.email()');
assertNotContains('v4: email does not emit z.string().email()', emailV4, 'z.string().email()');
assertContains('v4: refinements use import * as z', emailV4, 'import * as z from');

const urlV4 = generateRefinements({ profileUrl: 'https://example.com' }, '4');
assertContains('v4: url key → z.url()', urlV4, 'z.url()');
assertNotContains('v4: url does not emit z.string().url()', urlV4, 'z.string().url()');

const urlV4Value = generateRefinements({ website: 'https://example.com/path' }, '4');
assertContains('v4: https value → z.url()', urlV4Value, 'z.url()');

const uuidV4 = generateRefinements({ id: '550e8400-e29b-41d4-a716-446655440000' }, '4');
assertContains('v4: UUID value → z.uuidv4()', uuidV4, 'z.uuidv4()');
assertNotContains('v4: UUID does not emit z.string().uuid()', uuidV4, 'z.string().uuid()');

const datetimeV4 = generateRefinements({ createdAt: '2024-01-01T10:00:00Z' }, '4');
assertContains('v4: *At key with ISO date → z.iso.datetime()', datetimeV4, 'z.iso.datetime()');
assertNotContains('v4: datetime does not emit z.string().datetime()', datetimeV4, 'z.string().datetime()');

const datetimeKeyV4 = generateRefinements({ updatedDate: '2024-06-15' }, '4');
assertContains('v4: *Date key → z.iso.datetime()', datetimeKeyV4, 'z.iso.datetime()');

// --- Zod v3 refinements ---
console.log('\nZod v3 refinement syntax:');

const emailV3 = generateRefinements({ email: 'user@example.com' }, '3');
assertContains('v3: email key → z.string().email()', emailV3, 'z.string().email()');
assertNotContains('v3: email does not emit z.email()', emailV3, ': z.email()');
assertContains('v3: refinements use import { z }', emailV3, 'import { z } from');

const urlV3 = generateRefinements({ profileUrl: 'https://example.com' }, '3');
assertContains('v3: url key → z.string().url()', urlV3, 'z.string().url()');

const uuidV3 = generateRefinements({ id: '550e8400-e29b-41d4-a716-446655440000' }, '3');
assertContains('v3: UUID value → z.string().uuid()', uuidV3, 'z.string().uuid()');
assertNotContains('v3: UUID does not emit z.uuidv4()', uuidV3, 'z.uuidv4()');

const datetimeV3 = generateRefinements({ createdAt: '2024-01-01T10:00:00Z' }, '3');
assertContains('v3: *At key with ISO date → z.string().datetime()', datetimeV3, 'z.string().datetime()');
assertNotContains('v3: datetime does not emit z.iso.datetime()', datetimeV3, 'z.iso.datetime()');

// --- Version-agnostic refinements ---
console.log('\nVersion-agnostic refinements (same in v3 and v4):');

const passwordV4 = generateRefinements({ password: 'Secret123' }, '4');
assertContains('password key → z.string().min(8)', passwordV4, 'z.string().min(8)');

const passwordV3 = generateRefinements({ password: 'Secret123' }, '3');
assertContains('password key v3 → z.string().min(8)', passwordV3, 'z.string().min(8)');

const positiveV4 = generateRefinements({ price: 29.99 }, '4');
assertContains('price key → z.number().positive()', positiveV4, 'z.number().positive()');

const noRefinements = generateRefinements({ data: null }, '4');
assertContains('null field → no refinements message', noRefinements, 'No specific refinements detected');

// --- TypeScript type generation ---
console.log('\nTypeScript type generation:');

const stringTs = generateTypeScriptType({ name: 'Alice' });
assertContains('string field → string in TS type', stringTs, 'name: string');
assertContains('TS type starts with export type', stringTs, 'export type MyType');

const numberTs = generateTypeScriptType({ age: 25 });
assertContains('number field → number in TS type', numberTs, 'age: number');

const booleanTs = generateTypeScriptType({ active: true });
assertContains('boolean field → boolean in TS type', booleanTs, 'active: boolean');

const nullTs = generateTypeScriptType({ data: null });
assertContains('null field → null in TS type', nullTs, 'data: null');

const stringArrayTs = generateTypeScriptType({ tags: ['a', 'b'] });
assertContains('string array → string[] in TS type', stringArrayTs, 'string[]');

const emptyArrayTs = generateTypeScriptType({ items: [] });
assertContains('empty array → any[] in TS type', emptyArrayTs, 'any[]');

const nestedTs = generateTypeScriptType({ address: { city: 'NY', zip: '10001' } });
assertContains('nested object TS type contains city', nestedTs, 'city: string');
assertContains('nested object TS type contains zip', nestedTs, 'zip: string');

const mixedArrayTs = generateTypeScriptType({ data: [1, 'text'] });
assertContains('mixed array → union type in TS', mixedArrayTs, '(number | string)[]');

const customTypeName = generateTypeScriptType({ id: 1 }, 'UserRecord');
assertContains('custom type name used in export', customTypeName, 'export type UserRecord');

// --- Edge cases ---
console.log('\nEdge cases:');
assertContains('deeply nested (5 levels) generates z.string()',
    inferZodType({ a: { b: { c: { d: { e: 'deep' } } } } }), 'z.string()');

const arrayOfMixedObjects = inferZodType([{ id: 1 }, { id: '2' }]);
assertContains('array of objects with differing id types uses z.union', arrayOfMixedObjects, 'z.union');

const emptyObjectTs = generateTypeScriptType({});
assert('empty object TS type is {}', emptyObjectTs, 'export type MyType = {};');

const emptyObjectZod = inferZodType({});
assert('empty object Zod schema is z.object({})', emptyObjectZod, 'z.object({})');

// ============================================================
// Summary
// ============================================================

console.log('\n' + '='.repeat(50));
console.log(`Results: ${passed} passed, ${failed} failed out of ${passed + failed} tests`);

if (failed > 0) {
    console.log('\nFailed tests require attention before shipping.');
    process.exit(1);
} else {
    console.log('\nAll tests passed.');
}
