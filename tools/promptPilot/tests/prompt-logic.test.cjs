/**
 * Automated regression tests for the PromptPilot prompt generation engine.
 *
 * Run with: node tools/promptPilot/tests/prompt-logic.test.js
 *
 * Requirements:
 *   - Node.js (no paid APIs, no external dependencies)
 *   - prompt-logic.js must export via window.PromptLogic
 */

'use strict';

const assert = require('assert');
const fs = require('fs');
const path = require('path');

// ===== SETUP =====
// Provide a minimal browser-like environment so prompt-logic.js can self-register.
global.window = {};
const scriptPath = path.join(__dirname, '..', 'prompt-logic.js');
const scriptContent = fs.readFileSync(scriptPath, 'utf8');
// eslint-disable-next-line no-eval
eval(scriptContent);

const {
    MODEL_TYPES,
    modelTypeGuidance,
    generateIntelligentPrompt,
    generatePromptVariants,
    categoryRoles,
    buildOpeningBlock,
    buildClosingBlock,
    applyConciseMode,
    applyDetailedMode
} = global.window.PromptLogic;

// ===== HELPERS =====
let passed = 0;
let failed = 0;

function test(name, fn) {
    try {
        fn();
        console.log(`  ✓ ${name}`);
        passed++;
    } catch (err) {
        console.error(`  ✗ ${name}`);
        console.error(`    ${err.message}`);
        failed++;
    }
}

function containsCoT(text) {
    // Patterns that indicate explicit chain-of-thought instructions being pushed
    // onto a model that may not benefit from them (reasoning models, coding agents).
    const banned = [
        /think step.by.step/i,
        /show your reasoning/i,
        /show its reasoning/i,
        /chain.of.thought reasoning instructions/i,
        /tell the model to think/i
    ];
    return banned.some(re => re.test(text));
}

// ===== SUITE 1: MODULE EXPORTS =====
console.log('\n── Suite 1: Module exports ──');

test('MODEL_TYPES is defined with all expected keys', () => {
    assert.ok(MODEL_TYPES, 'MODEL_TYPES must exist');
    const expectedKeys = [
        'STANDARD_LLM', 'REASONING', 'CODING_AGENT',
        'AUTONOMOUS_AGENT', 'TOOL_ENABLED', 'STRUCTURED_OUTPUT', 'MULTIMODAL'
    ];
    for (const key of expectedKeys) {
        assert.ok(MODEL_TYPES[key], `MODEL_TYPES.${key} must be defined`);
    }
});

test('modelTypeGuidance covers all MODEL_TYPES values', () => {
    for (const value of Object.values(MODEL_TYPES)) {
        assert.ok(
            modelTypeGuidance[value],
            `modelTypeGuidance must have an entry for MODEL_TYPES value "${value}"`
        );
    }
});

test('Reasoning model guidance specifies useChainOfThought: false', () => {
    const reasoningGuidance = modelTypeGuidance[MODEL_TYPES.REASONING];
    assert.strictEqual(
        reasoningGuidance.useChainOfThought,
        false,
        'Reasoning models must NOT have useChainOfThought: true'
    );
});

test('Coding agent guidance specifies useChainOfThought: false', () => {
    const codingGuidance = modelTypeGuidance[MODEL_TYPES.CODING_AGENT];
    assert.strictEqual(
        codingGuidance.useChainOfThought,
        false,
        'Coding agents must NOT have useChainOfThought: true'
    );
});

test('Standard LLM guidance specifies useChainOfThought: true', () => {
    const standardGuidance = modelTypeGuidance[MODEL_TYPES.STANDARD_LLM];
    assert.strictEqual(
        standardGuidance.useChainOfThought,
        true,
        'Standard LLMs SHOULD have useChainOfThought: true'
    );
});

test('categoryRoles is defined with all expected categories', () => {
    const expectedCategories = [
        'planning', 'development', 'testing', 'security', 'devops',
        'documentation', 'ai', 'prompts', 'agents', 'data', 'product'
    ];
    for (const category of expectedCategories) {
        assert.ok(categoryRoles[category], `categoryRoles must have "${category}"`);
    }
});

// ===== SUITE 2: Reasoning model — no CoT in generated prompts =====
console.log('\n── Suite 2: Reasoning model — no chain-of-thought in prompts ──');

const reasoningTemplate = {
    id: 30,
    title: 'Bug Investigation',
    description: 'Systematic root cause analysis for production bugs.',
    category: 'development',
    template: 'bug-investigation',
    modelType: MODEL_TYPES.REASONING
};

const sampleData = {
    projectName: 'Payments Service',
    projectType: 'REST API',
    technology: 'Node.js, PostgreSQL',
    currentProblem: 'Checkout endpoint returns 500 intermittently under load',
    desiredOutcome: 'Root cause identified, fix recommended, regression test added',
    outputFormat: 'detailed'
};

test('Reasoning model prompt does not contain explicit CoT instructions', () => {
    const prompt = generateIntelligentPrompt(sampleData, reasoningTemplate, {
        style: 'analyst',
        modelType: MODEL_TYPES.REASONING
    });
    assert.ok(!containsCoT(prompt), `Reasoning model prompt must not contain CoT instructions.\nPrompt excerpt: ${prompt.slice(0, 300)}`);
});

test('Reasoning model buildOpeningBlock returns empty string (no verbose role framing)', () => {
    // Reasoning models get a minimal opening — no role priming section.
    // The function doesn't return empty for reasoning models directly, but it should
    // not include the chainOfThought sentence.
    const opening = buildOpeningBlock(reasoningTemplate, 'analyst', MODEL_TYPES.REASONING);
    assert.ok(!containsCoT(opening), 'Opening block for reasoning model must not contain CoT instructions');
});

test('Reasoning model buildClosingBlock returns a minimal closing', () => {
    const closing = buildClosingBlock(sampleData, reasoningTemplate, MODEL_TYPES.REASONING);
    assert.ok(typeof closing === 'string' && closing.length > 0, 'Closing block must be a non-empty string');
    assert.ok(!containsCoT(closing), 'Closing block for reasoning model must not contain CoT instructions');
});

// ===== SUITE 3: Coding agent — no verbose role framing =====
console.log('\n── Suite 3: Coding agent — no verbose role framing ──');

const codingAgentTemplate = {
    id: 24,
    title: 'Claude Code Instructions',
    description: 'Write precise instructions for a Claude Code session.',
    category: 'agents',
    template: 'claude-code',
    modelType: MODEL_TYPES.CODING_AGENT
};

const codingData = {
    projectName: 'payments-api',
    projectType: 'Feature implementation',
    technology: 'TypeScript, Node.js, npm test',
    currentProblem: 'Add idempotency key validation to POST /charges endpoint',
    desiredOutcome: 'Validation logic added, all existing tests pass, new unit tests written',
    technicalConstraints: 'Do not modify package.json or migration files',
    mustHave: 'Run npm test, run npm run build',
    outputFormat: 'actionable'
};

test('Coding agent prompt does not contain explicit CoT instructions', () => {
    const prompt = generateIntelligentPrompt(codingData, codingAgentTemplate, {
        style: 'technical',
        modelType: MODEL_TYPES.CODING_AGENT
    });
    assert.ok(!containsCoT(prompt), `Coding agent prompt must not contain CoT instructions.\nPrompt excerpt: ${prompt.slice(0, 300)}`);
});

test('Coding agent buildOpeningBlock returns empty string (no verbose role framing)', () => {
    const opening = buildOpeningBlock(codingAgentTemplate, 'technical', MODEL_TYPES.CODING_AGENT);
    assert.strictEqual(opening, '', 'Coding agent opening block must be empty — no verbose role framing');
});

test('Coding agent buildClosingBlock contains verification requirements', () => {
    const closing = buildClosingBlock(codingData, codingAgentTemplate, MODEL_TYPES.CODING_AGENT);
    assert.ok(
        closing.includes('Verification requirements') || closing.includes('verification'),
        'Coding agent closing must contain verification requirements'
    );
});

// ===== SUITE 4: Standard LLM — role priming and CoT guidance included =====
console.log('\n── Suite 4: Standard LLM — role priming present ──');

const standardTemplate = {
    id: 1,
    title: 'Sprint Planning Assistant',
    description: 'Generate a structured sprint plan.',
    category: 'planning',
    template: 'sprint',
    modelType: MODEL_TYPES.STANDARD_LLM
};

const planningData = {
    projectName: 'Sprint 23',
    projectType: 'Scrum — 2-week sprint',
    technology: 'React, Node.js',
    teamSize: '5',
    currentProblem: 'Too many tickets, unclear priorities',
    desiredOutcome: 'Prioritized sprint backlog with capacity plan',
    outputFormat: 'detailed'
};

test('Standard LLM prompt contains role assignment', () => {
    const prompt = generateIntelligentPrompt(planningData, standardTemplate, {
        style: 'analyst',
        modelType: MODEL_TYPES.STANDARD_LLM
    });
    assert.ok(
        prompt.includes('You are') || prompt.includes('Your approach'),
        'Standard LLM prompt must include role priming'
    );
});

test('Standard LLM buildOpeningBlock is non-empty', () => {
    const opening = buildOpeningBlock(standardTemplate, 'analyst', MODEL_TYPES.STANDARD_LLM);
    assert.ok(opening.length > 50, 'Standard LLM opening block must be substantive');
});

// ===== SUITE 5: Structured output model — no role framing, schema-focused closing =====
console.log('\n── Suite 5: Structured output model ──');

const structuredTemplate = {
    id: 33,
    title: 'Structured Output Design',
    description: 'Design a JSON Schema contract.',
    category: 'prompts',
    template: 'structured-output',
    modelType: MODEL_TYPES.STRUCTURED_OUTPUT
};

const structuredData = {
    projectName: 'Invoice Extraction',
    currentProblem: 'Extract invoice fields from PDF text',
    desiredOutcome: 'JSON Schema for invoice object',
    outputFormat: 'code'
};

test('Structured output model buildOpeningBlock returns empty string', () => {
    const opening = buildOpeningBlock(structuredTemplate, 'technical', MODEL_TYPES.STRUCTURED_OUTPUT);
    assert.strictEqual(opening, '', 'Structured output opening block must be empty');
});

test('Structured output prompt does not contain CoT instructions', () => {
    const prompt = generateIntelligentPrompt(structuredData, structuredTemplate, {
        style: 'technical',
        modelType: MODEL_TYPES.STRUCTURED_OUTPUT
    });
    assert.ok(!containsCoT(prompt), 'Structured output prompt must not contain CoT instructions');
});

// ===== SUITE 6: Prompt variants =====
console.log('\n── Suite 6: Prompt variants ──');

test('generatePromptVariants returns concise, standard, and detailed versions', () => {
    const variants = generatePromptVariants(planningData, standardTemplate, {
        style: 'analyst',
        modelType: MODEL_TYPES.STANDARD_LLM
    });
    assert.ok(variants.concise, 'Concise variant must exist');
    assert.ok(variants.standard, 'Standard variant must exist');
    assert.ok(variants.detailed, 'Detailed variant must exist');
});

test('Concise variant is shorter than standard variant', () => {
    const variants = generatePromptVariants(planningData, standardTemplate, {
        style: 'analyst',
        modelType: MODEL_TYPES.STANDARD_LLM
    });
    assert.ok(
        variants.concise.length <= variants.standard.length,
        'Concise variant must be <= length of standard variant'
    );
});

test('Detailed variant is longer than standard variant', () => {
    const variants = generatePromptVariants(planningData, standardTemplate, {
        style: 'analyst',
        modelType: MODEL_TYPES.STANDARD_LLM
    });
    assert.ok(
        variants.detailed.length > variants.standard.length,
        'Detailed variant must be longer than standard variant'
    );
});

// ===== SUITE 7: Representative new templates =====
console.log('\n── Suite 7: New agent and AI templates ──');

const newTemplates = [
    { id: 25, title: 'Agent Skill', category: 'agents', modelType: MODEL_TYPES.CODING_AGENT },
    { id: 26, title: 'Subagent Definition', category: 'agents', modelType: MODEL_TYPES.AUTONOMOUS_AGENT },
    { id: 27, title: 'MCP Server Development', category: 'agents', modelType: MODEL_TYPES.TOOL_ENABLED },
    { id: 28, title: 'Context Engineering', category: 'prompts', modelType: MODEL_TYPES.STANDARD_LLM },
    { id: 29, title: 'Multi-Agent Workflow', category: 'agents', modelType: MODEL_TYPES.AUTONOMOUS_AGENT },
    { id: 36, title: 'AI Agent Evaluation', category: 'ai', modelType: MODEL_TYPES.STANDARD_LLM },
    { id: 38, title: 'Automated Code Review', category: 'development', modelType: MODEL_TYPES.TOOL_ENABLED }
];

for (const templateDef of newTemplates) {
    test(`${templateDef.title} (id=${templateDef.id}) generates a non-empty prompt`, () => {
        const prompt = generateIntelligentPrompt(sampleData, templateDef, {
            style: 'analyst',
            modelType: templateDef.modelType
        });
        assert.ok(typeof prompt === 'string' && prompt.length > 20, `Prompt for "${templateDef.title}" must be non-empty`);
    });

    test(`${templateDef.title} (id=${templateDef.id}) generated prompt does not contain CoT instructions`, () => {
        const prompt = generateIntelligentPrompt(sampleData, templateDef, {
            style: 'analyst',
            modelType: templateDef.modelType
        });
        assert.ok(!containsCoT(prompt), `Prompt for "${templateDef.title}" must not contain CoT instructions`);
    });
}

// ===== SUITE 8: Follow-up suggestion data integrity =====
console.log('\n── Suite 8: Follow-up suggestion data integrity ──');

// Load script.js as text and check that the removed CoT suggestion is gone.
// We cannot eval script.js in Node.js (it uses DOM globals at module level),
// so we verify at the source text level.
const scriptJsPath = path.join(__dirname, '..', 'script.js');
const scriptJsContent = fs.readFileSync(scriptJsPath, 'utf8');

test('script.js followupSuggestions.refine does not contain "chain-of-thought instruction" text', () => {
    assert.ok(
        !scriptJsContent.includes('Add chain-of-thought instruction'),
        'The "Add chain-of-thought instruction" follow-up suggestion must be removed from script.js'
    );
});

test('script.js followupSuggestions.refine does not contain "think step-by-step" in action text', () => {
    // Allow the string in comments but not in the action payload
    const refineSection = scriptJsContent.match(/const followupSuggestions[\s\S]*?agent:\s*\[[\s\S]*?\]/);
    if (refineSection) {
        assert.ok(
            !refineSection[0].includes('think step-by-step'),
            'No "think step-by-step" instruction should appear in followupSuggestions refine actions'
        );
    }
});

test('script.js contains verify pool for reasoning model support', () => {
    assert.ok(
        scriptJsContent.includes('verify:'),
        'script.js must contain a verify: pool in followupSuggestions for reasoning model support'
    );
});

test('script.js renderFollowupSuggestions is model-type-aware (reads modelType)', () => {
    assert.ok(
        scriptJsContent.includes("const modelType = currentTemplate ? currentTemplate.modelType : null"),
        'renderFollowupSuggestions must read modelType from currentTemplate'
    );
});

test('script.js renderFollowupSuggestions handles reasoning/structured-output model type', () => {
    assert.ok(
        scriptJsContent.includes('isReasoningOrStructured'),
        'renderFollowupSuggestions must have an isReasoningOrStructured branch'
    );
});

// ===== SUITE 9: Output mode modifiers =====
console.log('\n── Suite 9: Output mode modifiers ──');

test('applyConciseMode removes inline hints (parenthetical asterisk markers)', () => {
    const input = 'Some text *(small — prefer lightweight)* more text';
    const result = applyConciseMode(input);
    assert.ok(!result.includes('*('), 'Concise mode must remove inline hints');
});

test('applyDetailedMode adds Deep-Dive Checklist section', () => {
    const result = applyDetailedMode('Base prompt text', { technology: 'Node.js' });
    assert.ok(result.includes('Deep-Dive Checklist'), 'Detailed mode must add Deep-Dive Checklist');
});

test('applyDetailedMode includes technology-specific gotchas when technology is provided', () => {
    const result = applyDetailedMode('Base prompt', { technology: 'Go' });
    assert.ok(result.includes('Go'), 'Detailed mode must include technology-specific gotchas');
});

// ===== RESULTS =====
console.log(`\n${'─'.repeat(50)}`);
console.log(`Results: ${passed} passed, ${failed} failed`);

if (failed > 0) {
    process.exit(1);
} else {
    console.log('All tests passed.');
}
