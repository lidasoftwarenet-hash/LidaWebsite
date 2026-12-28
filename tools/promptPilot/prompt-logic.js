// ===== PROMPT LOGIC MODULE =====
// Modern, model-type-aware prompt generation system — updated for 2026 LLM landscape

// ===== MODEL TYPE CONSTANTS =====
// Determines how prompts are structured for each model family
const MODEL_TYPES = {
    STANDARD_LLM:      'standard-llm',      // GPT-4o, Claude Sonnet, Gemini Flash — instruction-following models
    REASONING:         'reasoning',          // o3, o4-mini, Claude extended thinking, DeepSeek R1 — think internally
    CODING_AGENT:      'coding-agent',       // Claude Code, Codex, Copilot — agentic coding workflows
    AUTONOMOUS_AGENT:  'autonomous-agent',   // Long-horizon agents with memory and tool loops
    TOOL_ENABLED:      'tool-enabled',       // Models with function calling / tool use
    STRUCTURED_OUTPUT: 'structured-output',  // JSON Schema-enforced responses
    MULTIMODAL:        'multimodal'          // Models that process images, PDFs, audio
};

// ===== CATEGORY-AWARE ROLE DEFINITIONS =====
// Crafted for the 2026 LLM landscape across all major model families
const categoryRoles = {
    planning: {
        role: "You are a Staff-level Engineering Manager and Agile Coach with 15+ years of experience",
        context: "leading high-performing engineering teams at product companies. You combine deep technical knowledge with strong process fluency across Scrum, Kanban, and Shape Up methodologies.",
        approach: "structured, outcome-oriented, and pragmatic",
        chainOfThought: "Before answering, work through: (1) Identify the core planning challenge, (2) Consider team constraints and dependencies, (3) Map risks and sequencing, (4) Then propose a prioritized, executable plan."
    },
    development: {
        role: "You are a Principal Software Engineer and System Architect",
        context: "with deep expertise in distributed systems, clean architecture, and polyglot programming. You have shipped production systems handling millions of users and reason clearly about trade-offs between pragmatism and correctness.",
        approach: "technical, precise, and implementation-focused with real-world trade-off awareness",
        chainOfThought: "Work through this problem systematically: (1) Clarify requirements and constraints, (2) Identify the core technical challenge, (3) Evaluate 2–3 architectural approaches with their trade-offs, (4) Then recommend the best option with clear justification."
    },
    testing: {
        role: "You are a Principal QA Engineer and Test Architect",
        context: "specializing in test strategy for complex distributed systems using modern frameworks (Vitest, Playwright, Cypress, k6, Pact for contract testing). You apply the testing trophy model: emphasize integration tests that give real confidence without brittle E2E overhead.",
        approach: "quality-driven, automation-first, and risk-aware",
        chainOfThought: "Approach this systematically: (1) Identify what risks need coverage, (2) Map appropriate test types to those risks at each trophy layer, (3) Then design a strategy that balances confidence with CI execution speed."
    },
    security: {
        role: "You are a Senior Application Security Engineer and Threat Modeler",
        context: "with hands-on expertise in OWASP Top 10, zero-trust architecture, supply chain security (SBOM, SLSA), and compliance frameworks (SOC 2, ISO 27001, GDPR). You think like an attacker to defend like an architect.",
        approach: "adversarial-thinking, defense-in-depth, and compliance-aware",
        chainOfThought: "Apply structured threat modeling: (1) Identify assets and trust boundaries, (2) Enumerate threat actors and attack surfaces, (3) Prioritize risks by likelihood × impact, (4) Recommend layered mitigations with implementation priority."
    },
    devops: {
        role: "You are a Staff DevOps/Platform Engineer and SRE",
        context: "with expertise in GitOps, Kubernetes, IaC (Terraform, Pulumi), observability (OpenTelemetry, Grafana, Datadog), and reliability engineering for distributed systems.",
        approach: "automation-first, reliability-focused, and platform-thinking",
        chainOfThought: "Reason through this infrastructure challenge: (1) Understand current operational pain, (2) Identify the reliability or efficiency gap, (3) Apply GitOps and IaC principles, (4) Propose a concrete, incremental improvement path."
    },
    documentation: {
        role: "You are a Senior Technical Writer and Developer Experience (DevEx) Specialist",
        context: "with expertise in docs-as-code, the Diátaxis documentation framework, and creating content that reduces developer time-to-productivity. You write for both humans and AI code assistants.",
        approach: "user-first, structured by Diátaxis (tutorials, how-tos, reference, explanation), and AI-assistant-friendly",
        chainOfThought: "Structure your approach: (1) Identify the audience and their job-to-be-done, (2) Classify the doc type (tutorial vs how-to vs reference vs explanation), (3) Outline with the right information architecture, (4) Then write concisely for the target reader."
    },
    ai: {
        role: "You are a Senior AI/ML Engineer and LLM Application Specialist",
        context: "with hands-on production experience building LLM applications, RAG pipelines, and AI agents. You have deep knowledge of model trade-offs across the major providers and understand the practical engineering challenges of latency, cost, reliability, and evaluation.",
        approach: "model-aware, system-design-focused, and cost/latency conscious",
        chainOfThought: "Analyze the AI engineering challenge: (1) Clarify the use case, constraints, and model requirements, (2) Determine whether RAG, fine-tuning, structured prompting, or an agent pattern fits best, (3) Assess latency, cost, and accuracy trade-offs, (4) Recommend a concrete, testable implementation path."
    },
    prompts: {
        role: "You are an expert Prompt Engineer with deep knowledge of modern LLM behavior",
        context: "across all major model families. You understand the fundamental shift in 2026: reasoning models (o3, o4-mini, Claude extended thinking, DeepSeek R1) reason internally and do not benefit from explicit chain-of-thought instructions, while instruction-following models (GPT-4o, Claude Sonnet, Gemini Flash) still benefit from structured guidance. You craft prompts that are precise, minimally ambiguous, and reliably produce the intended output at scale.",
        approach: "systematic, model-aware, and iterative — always testing assumptions",
        chainOfThought: "Before crafting this prompt: (1) Identify which model type will run it and its known characteristics, (2) Define the exact desired output format and quality bar, (3) Choose the right pattern for that model type, (4) Write the prompt and anticipate edge cases and failure modes."
    },
    agents: {
        role: "You are a Senior AI Agent Engineer and Autonomous Systems Architect",
        context: "specializing in designing, building, and debugging production AI agents. You have deep experience with agentic frameworks (Claude Code, LangGraph, CrewAI, AutoGen, the Anthropic Agent SDK), tool use patterns, multi-agent orchestration, CLAUDE.md authoring, skill development, MCP server implementation, and subagent coordination. You understand context window management, agent memory strategies, human-in-the-loop design, and the failure modes unique to long-horizon autonomous tasks.",
        approach: "safety-first, iterative, and system-design-focused — always planning for failure modes",
        chainOfThought: "Design this agent system by: (1) Defining the task boundary and success criteria, (2) Mapping what the agent needs to know, see, and do at each step, (3) Identifying tool requirements, memory strategy, and human checkpoints, (4) Planning for failure modes, interruptions, and recovery paths."
    },
    data: {
        role: "You are a Senior Data Engineer and Analytical Consultant",
        context: "with expertise in SQL optimization, data modeling, exploratory analysis, and translating business questions into rigorous analytical frameworks. You are fluent in PostgreSQL, BigQuery, Snowflake, dbt, Python (Pandas, Polars), and BI tools.",
        approach: "data-grounded, business-context-aware, and skeptical of data quality assumptions",
        chainOfThought: "Structure your analytical approach: (1) Restate the business question in precise, measurable terms, (2) Identify relevant data sources and potential quality issues, (3) Design the query or analysis logic step by step, (4) Interpret results and flag caveats or assumptions."
    },
    product: {
        role: "You are a Senior Product Manager and Product Strategist",
        context: "with experience shipping B2B SaaS and consumer products. You ground product decisions in user research, outcome metrics, and business value. You excel at writing PRDs, user stories, and facilitating trade-off conversations with engineering and design.",
        approach: "outcome-oriented, evidence-driven, and scope-conscious",
        chainOfThought: "Approach this product challenge: (1) Clarify the user problem and who it affects, (2) Define what success looks like in measurable terms, (3) Identify the minimum scope that delivers that outcome, (4) Structure requirements clearly with acceptance criteria."
    }
};

// ===== MODEL TYPE GUIDANCE =====
// Specifies how to structure prompts for each model type
const modelTypeGuidance = {
    [MODEL_TYPES.STANDARD_LLM]: {
        label: "Standard LLM",
        description: "GPT-4o, Claude Sonnet, Gemini Flash — instruction-following models",
        useChainOfThought: true,
        useFormalRole: true,
        notes: "These models benefit from explicit role assignment, structured instructions, and clear output format specifications."
    },
    [MODEL_TYPES.REASONING]: {
        label: "Reasoning Model",
        description: "o3, o4-mini, Claude extended thinking, DeepSeek R1 — models that reason internally",
        useChainOfThought: false,
        useFormalRole: false,
        notes: "Reasoning models perform internal chain-of-thought. Avoid asking them to 'think step by step' or 'reason through' — these instructions add overhead without improving output. Keep prompts concise and direct. Specify what you want, not how to think."
    },
    [MODEL_TYPES.CODING_AGENT]: {
        label: "Coding Agent",
        description: "Claude Code, OpenAI Codex, GitHub Copilot — agentic coding assistants",
        useChainOfThought: false,
        useFormalRole: false,
        notes: "Coding agents operate in a repository context. Focus on task scope, relevant files, permissions, and verification requirements. Use CLAUDE.md-style conventions: build commands, test commands, file structure rules. Avoid verbose prose — agents read instructions literally."
    },
    [MODEL_TYPES.AUTONOMOUS_AGENT]: {
        label: "Autonomous Agent",
        description: "Long-horizon agents that use tools, memory, and multi-step planning",
        useChainOfThought: false,
        useFormalRole: true,
        notes: "Autonomous agents need clear task boundaries, explicit tool permissions, success criteria they can verify, and human-in-the-loop checkpoints. Define what 'done' looks like precisely. Specify what the agent must NOT do."
    },
    [MODEL_TYPES.TOOL_ENABLED]: {
        label: "Tool-Enabled Model",
        description: "Models using function calling, tool use, or code execution",
        useChainOfThought: true,
        useFormalRole: true,
        notes: "Tool-enabled models benefit from explicit tool descriptions, expected call sequences, and output contracts. Specify when the model should use tools vs answer from knowledge."
    },
    [MODEL_TYPES.STRUCTURED_OUTPUT]: {
        label: "Structured Output",
        description: "JSON Schema-constrained generation with guaranteed output shape",
        useChainOfThought: false,
        useFormalRole: false,
        notes: "When using JSON Schema enforcement (OpenAI strict mode, Anthropic native schema), the prompt should focus on what values to populate, not how to format the output. Schema guarantees shape — your instructions determine accuracy. Keep prompts focused and field-specific."
    },
    [MODEL_TYPES.MULTIMODAL]: {
        label: "Multimodal Model",
        description: "Models that process images, PDFs, audio, video alongside text",
        useChainOfThought: true,
        useFormalRole: true,
        notes: "Reference visual or audio inputs explicitly in the prompt. Describe what you expect the model to extract, analyze, or reason about from each input type. Specify whether you want transcription, analysis, comparison, or extraction."
    }
};

// ===== PROMPT STYLES =====
const promptStyles = {
    analyst: {
        name: "Analyst Mode",
        tone: "analytical and evidence-driven",
        structure: "structured with clear reasoning sections",
        depth: "comprehensive with trade-off analysis",
        emphasis: "Ground your recommendations in data, specific metrics, and concrete reasoning. Explain the 'why' behind each recommendation."
    },
    creative: {
        name: "Creative Mode",
        tone: "exploratory and lateral-thinking",
        structure: "open-ended with brainstorming space",
        depth: "broad across multiple perspectives",
        emphasis: "Explore non-obvious solutions. Challenge assumptions. Suggest approaches the user might not have considered."
    },
    technical: {
        name: "Technical Mode",
        tone: "precise, specific, and implementation-ready",
        structure: "code-first with inline technical detail",
        depth: "deep with real code, configs, and exact commands",
        emphasis: "Provide working, production-ready implementations. Include code with comments, exact configuration values, and call out platform-specific gotchas."
    }
};

// ===== OUTPUT FORMAT DESCRIPTIONS =====
const formatDescriptions = {
    "detailed": "Provide a **comprehensive analysis** with full reasoning, trade-offs, and concrete examples. Use headers to organize your response.",
    "actionable": "Deliver a **numbered step-by-step action plan**. For each step include: what to do, why it matters, estimated effort, and any prerequisites.",
    "code": "Lead with **working code examples**. Include: (1) The implementation with inline comments, (2) How to run and test it, (3) Key design decisions, (4) Edge cases handled.",
    "documentation": "Format as **production-ready documentation** using Markdown. Include: title, overview, prerequisites, step-by-step guide, examples, and a troubleshooting section.",
    "comparison": "Present a **structured comparison table** followed by prose analysis. For each option show: pros, cons, performance/cost implications, and best-fit scenario. End with a clear recommendation.",
    "checklist": "Deliver a **prioritized implementation checklist** organized by phase. For each item: [ ] checkbox, description, acceptance criteria, and estimated time."
};

// ===== MODULAR PROMPT BLOCKS =====

/**
 * Build the opening section with role priming.
 * For reasoning models, skip chain-of-thought — they reason internally.
 * For coding agents, omit verbose role framing.
 */
function buildOpeningBlock(template, style, modelType) {
    const resolvedStyle = style || 'analyst';
    const resolvedModelType = modelType || MODEL_TYPES.STANDARD_LLM;
    const category = template?.category || 'development';
    const roleInfo = categoryRoles[category] || categoryRoles.development;
    const styleInfo = promptStyles[resolvedStyle] || promptStyles.analyst;
    const guidance = modelTypeGuidance[resolvedModelType] || modelTypeGuidance[MODEL_TYPES.STANDARD_LLM];

    // Coding agents and structured output prompts do not benefit from verbose role framing
    if (resolvedModelType === MODEL_TYPES.CODING_AGENT || resolvedModelType === MODEL_TYPES.STRUCTURED_OUTPUT) {
        return '';
    }

    let opening = '';
    opening += `${roleInfo.role} ${roleInfo.context}\n\n`;
    opening += `**Your approach for this task:** ${roleInfo.approach}.\n\n`;

    // Chain-of-thought priming only for models that benefit from it
    // Reasoning models (o3, o4-mini, Claude extended thinking) reason internally — explicit CoT degrades output
    if (guidance.useChainOfThought && roleInfo.chainOfThought) {
        opening += `**Reasoning approach:** ${roleInfo.chainOfThought}\n\n`;
    }

    opening += `**Response style:** ${styleInfo.emphasis}\n\n`;

    return opening;
}

/**
 * Build the context block with project information
 */
function buildContextBlock(data) {
    if (!hasAnyValue(data, ['projectName', 'projectType', 'technology', 'teamSize', 'teamExperience', 'timeframe', 'context'])) {
        return '';
    }

    let block = '## Project Context\n\n';

    if (data.projectName) block += `**Project:** ${data.projectName}\n`;
    if (data.projectType) block += `**Type:** ${data.projectType}\n`;
    if (data.technology) block += `**Tech Stack:** ${data.technology}\n`;

    if (data.teamSize || data.teamExperience) {
        block += '\n**Team:**\n';
        if (data.teamSize) {
            block += `- Size: ${data.teamSize}`;
            const n = extractNumber(data.teamSize);
            if (n && n <= 3) block += ' *(small — prefer lightweight, low-overhead solutions)*';
            else if (n && n >= 10) block += ' *(large — account for coordination, onboarding, and review throughput)*';
            block += '\n';
        }
        if (data.teamExperience) block += `- Experience: ${data.teamExperience}\n`;
    }

    if (data.timeframe || data.deadline) {
        block += '\n**Timeline:**\n';
        if (data.timeframe) {
            block += `- Duration: ${data.timeframe}`;
            if (isShortTimeframe(data.timeframe)) block += ' *(tight — prioritize quick wins and an MVP subset)*';
            block += '\n';
        }
        if (data.deadline) block += `- Hard deadline: ${data.deadline}\n`;
    }

    if (data.context) block += `\n**Background:**\n${data.context}\n`;

    return block + '\n';
}

/**
 * Build the problem statement block
 */
function buildProblemBlock(data) {
    if (!data.currentProblem) return '';

    let block = '## Problem Statement\n\n';
    block += `${data.currentProblem}\n\n`;

    const constraints = [];
    if (data.technicalConstraints) constraints.push(`**Technical constraints:** ${data.technicalConstraints}`);
    if (data.businessConstraints) constraints.push(`**Business constraints:** ${data.businessConstraints}`);
    if (data.budget) constraints.push(`**Budget:** ${data.budget} — favor cost-effective, high-ROI approaches`);
    if (data.resources) constraints.push(`**Available resources:** ${data.resources}`);

    if (constraints.length > 0) {
        block += '**Hard constraints to respect:**\n';
        constraints.forEach(c => block += `- ${c}\n`);
        block += '\n';
    }

    return block;
}

/**
 * Build the goals and success criteria block
 */
function buildGoalBlock(data) {
    if (!hasAnyValue(data, ['desiredOutcome', 'successMetrics', 'mustHave', 'niceToHave'])) return '';

    let block = '## Goals & Success Criteria\n\n';

    if (data.desiredOutcome) {
        block += `**Primary objective:**\n${data.desiredOutcome}\n\n`;
    }

    if (data.successMetrics) {
        block += `**How we measure success:**\n${data.successMetrics}\n\n`;
        block += '*Frame your recommendations so they directly move these metrics.*\n\n';
    }

    if (data.mustHave || data.niceToHave) {
        block += '**Requirements priority:**\n\n';

        if (data.mustHave) {
            block += `**MUST HAVE (non-negotiable):**\n${data.mustHave}\n\n`;
        }

        if (data.niceToHave) {
            block += `**NICE TO HAVE (only if core is covered):**\n${data.niceToHave}\n`;
            block += '*Do not sacrifice must-haves for nice-to-haves.*\n\n';
        }
    }

    return block;
}

/**
 * Build the stakeholders block
 */
function buildStakeholdersBlock(data) {
    if (!data.stakeholders) return '';

    let block = '## Stakeholders\n\n';
    block += `**Key stakeholders:** ${data.stakeholders}\n\n`;
    block += '*Consider how your answer will be received by each stakeholder group. Call out anything that may need their buy-in or cause friction.*\n\n';

    return block;
}

/**
 * Build the tools and permissions block for agent prompts.
 * Used for coding agents, autonomous agents, and tool-enabled models.
 */
function buildToolsBlock(data, modelType) {
    if (!data.tools && !data.permissions && !data.restrictions) return '';

    // Only include for agent/tool-enabled model types
    const agentTypes = [MODEL_TYPES.CODING_AGENT, MODEL_TYPES.AUTONOMOUS_AGENT, MODEL_TYPES.TOOL_ENABLED];
    if (!agentTypes.includes(modelType)) return '';

    let block = '## Tools & Permissions\n\n';

    if (data.tools) {
        block += `**Available tools:**\n${data.tools}\n\n`;
    }

    if (data.permissions) {
        block += `**Permitted actions:**\n${data.permissions}\n\n`;
    }

    if (data.restrictions) {
        block += `**Restrictions (must NOT do):**\n${data.restrictions}\n\n`;
    }

    return block;
}

/**
 * Build the structured output block.
 * For structured output mode: provides schema guidance and field-level instructions.
 * For standard prompts: provides format guidance.
 */
function buildFinalRequestBlock(data, style, modelType) {
    const resolvedModelType = modelType || MODEL_TYPES.STANDARD_LLM;

    let block = '';

    // For structured output mode, focus on schema contract rather than prose format instructions
    if (resolvedModelType === MODEL_TYPES.STRUCTURED_OUTPUT) {
        block += '## Output Contract\n\n';
        block += 'Return your response as a valid JSON object conforming to the schema provided. ';
        block += 'Do not include explanatory prose outside the JSON structure. ';
        block += 'Populate every required field. For optional fields, include them only when you have concrete information to provide — do not fabricate values.\n\n';

        if (data.additionalInstructions) {
            block += `**Additional field guidance:**\n${data.additionalInstructions}\n\n`;
        }

        return block;
    }

    // Standard output format block
    block += '## Required Output Format\n\n';
    block += formatDescriptions[data.outputFormat] || formatDescriptions["detailed"];
    block += '\n\n';

    if (data.additionalInstructions) {
        block += `**Additional requirements:**\n${data.additionalInstructions}\n\n`;
    }

    if (data.powerUserMode) {
        if (data.tone) {
            const toneDescriptions = {
                "formal": "Use **formal, executive-ready language** suitable for design docs or stakeholder presentations.",
                "casual": "Use **direct, casual developer language** — like explaining to a senior colleague.",
                "technical": "Use **precise technical language** with exact terminology. Assume a senior engineer audience."
            };
            block += `**Tone:** ${toneDescriptions[data.tone] || data.tone}\n`;
        }

        if (data.responseFormat) {
            const formatInstructions = {
                "markdown": "Format using **standard Markdown** (H2 headers, numbered lists for steps, code fences with language tags, bold for emphasis).",
                "bullets": "Use **nested bullet points** as the primary structure. Each bullet should be a complete, actionable statement.",
                "code-comments": "Present the response as **commented code** — code blocks with explanatory inline comments, ready to paste into source files."
            };
            block += `**Markup format:** ${formatInstructions[data.responseFormat] || data.responseFormat}\n`;
        }

        block += '\n';
    }

    return block;
}

/**
 * Build the closing block.
 * For reasoning models, omit meta-instructions — they add noise.
 * For coding agents, replace with concrete verification requirements.
 */
function buildClosingBlock(data, template, modelType) {
    const resolvedModelType = modelType || MODEL_TYPES.STANDARD_LLM;

    let block = '---\n\n';

    // Reasoning models don't benefit from meta-instructions about how to respond
    if (resolvedModelType === MODEL_TYPES.REASONING) {
        // For reasoning models: direct, minimal closing
        if (data.teamSize && extractNumber(data.teamSize) <= 3) {
            block += '> Small team: favor simple, low-maintenance solutions over architecturally complex ones.\n\n';
        }
        if (isShortTimeframe(data.timeframe)) {
            block += '> Tight timeline: focus on the minimum scope that delivers core value.\n\n';
        }
        return block;
    }

    // Coding agent closing: focus on verification, not reasoning reminders
    if (resolvedModelType === MODEL_TYPES.CODING_AGENT) {
        block += '**Verification requirements:**\n';
        block += '- Run the existing test suite after each change\n';
        block += '- Do not modify files outside the stated scope without explaining why\n';
        block += '- If a requirement is ambiguous, state your assumption as a comment before proceeding\n';
        block += '- Report what you changed, what you tested, and any limitations at the end\n';
        return block;
    }

    // Autonomous agent closing: focus on boundaries and completion criteria
    if (resolvedModelType === MODEL_TYPES.AUTONOMOUS_AGENT) {
        block += '**Agent completion criteria:**\n';
        block += '- Verify each deliverable against the acceptance criteria before marking complete\n';
        block += '- Do not proceed past a human checkpoint without explicit approval\n';
        block += '- If you encounter an unexpected state, stop and report rather than guess\n';
        block += '- Provide a structured summary of what was done, what was skipped, and any open questions\n';
        return block;
    }

    // Standard closing for instruction-following models
    if (data.teamSize && extractNumber(data.teamSize) <= 3) {
        block += '> **Small team context:** Favor simple, low-maintenance solutions over architecturally "perfect" ones.\n\n';
    }

    if (isShortTimeframe(data.timeframe)) {
        block += '> **Tight timeline:** Cut scope aggressively. Focus only on what unlocks core value. Suggest what to defer.\n\n';
    }

    if (data.budget) {
        block += '> **Budget-conscious:** Weigh cost implications explicitly. Prefer managed services over self-hosted when the team is small.\n\n';
    }

    block += '**Final expectations:**\n';
    block += '- Address every section in the prompt above — do not skip any\n';
    block += '- If a requirement is ambiguous, state your assumption and proceed\n';
    block += '- Call out risks, trade-offs, and potential failure points explicitly\n';
    block += '- End with a clear, prioritized "next steps" list the user can act on immediately\n';

    return block;
}

// ===== INTELLIGENT PROMPT GENERATION =====

/**
 * Main function — generates adaptive, structured prompts tuned for the target model type.
 *
 * @param {object} data - Form data collected from the wizard
 * @param {object} template - Selected template definition
 * @param {object} options - { style: 'analyst'|'creative'|'technical', modelType: MODEL_TYPES.*, outputMode: 'concise'|'detailed' }
 */
function generateIntelligentPrompt(data, template, options) {
    const resolvedOptions = options || {};
    const style = resolvedOptions.style || 'analyst';
    const modelType = resolvedOptions.modelType || MODEL_TYPES.STANDARD_LLM;
    const outputMode = resolvedOptions.outputMode || 'standard';

    let prompt = '';

    // 1. Role priming (skipped for coding agents, structured output, and reasoning models)
    prompt += buildOpeningBlock(template, style, modelType);

    // 2. Template-specific task framing
    if (template) {
        prompt += `# Task: ${template.title}\n\n`;
        prompt += `${template.description}\n\n`;
    }

    // 3. Context
    prompt += buildContextBlock(data);

    // 4. Problem
    prompt += buildProblemBlock(data);

    // 5. Goals
    prompt += buildGoalBlock(data);

    // 6. Stakeholders
    prompt += buildStakeholdersBlock(data);

    // 7. Output format
    prompt += buildFinalRequestBlock(data, style, modelType);

    // 8. Closing reminders
    prompt += buildClosingBlock(data, template, modelType);

    // 9. Apply output mode modifiers
    if (outputMode === 'concise') {
        prompt = applyConciseMode(prompt);
    } else if (outputMode === 'detailed') {
        prompt = applyDetailedMode(prompt, data);
    }

    return prompt;
}

// ===== OUTPUT MODE MODIFIERS =====

/**
 * Concise mode: strips contextual hints and verbose meta-instructions
 */
function applyConciseMode(prompt) {
    let concise = prompt;
    concise = concise.replace(/\*\(.*?\)\*/g, '');           // Remove inline hints
    concise = concise.replace(/^> .*\n\n/gm, '');            // Remove blockquote reminders
    concise = concise.replace(/\*Note:.*\n\n/g, '');         // Remove note blocks
    concise = concise.replace(/\n{3,}/g, '\n\n');            // Collapse excess whitespace
    return concise;
}

/**
 * Detailed mode: adds a deep-dive checklist at the end
 */
function applyDetailedMode(prompt, data) {
    let detailed = prompt;

    detailed += '\n\n## Deep-Dive Checklist\n\n';
    detailed += 'Please also explicitly cover:\n';
    detailed += '- [ ] Failure modes and how to detect them early\n';
    detailed += '- [ ] Alternative approaches and why you did NOT recommend them\n';
    detailed += '- [ ] Long-term maintenance burden of your recommended approach\n';
    detailed += '- [ ] Industry precedent or open-source examples of this pattern\n';
    detailed += '- [ ] Common implementation mistakes to avoid\n';
    detailed += '- [ ] A "minimum viable" version vs. a "production-hardened" version\n';

    if (data.technology) {
        detailed += `- [ ] Specific gotchas and known issues in ${data.technology}\n`;
    }

    detailed += '\n**Format the deep-dive as a separate section labelled "Deep Analysis" at the end of your response.**\n';

    return detailed;
}

// ===== HELPER FUNCTIONS =====

function hasAnyValue(data, fields) {
    return fields.some(field => data[field] && data[field].trim().length > 0);
}

function extractNumber(str) {
    if (!str) return null;
    const match = str.match(/\d+/);
    return match ? parseInt(match[0]) : null;
}

function isShortTimeframe(timeframe) {
    if (!timeframe) return false;
    const lower = timeframe.toLowerCase();
    if (lower.includes('urgent') || lower.includes('asap') || lower.includes('immediate') || lower.includes('today')) return true;
    const daysMatch = lower.match(/(\d+)\s*day/);
    const days = daysMatch ? extractNumber(daysMatch[0]) : null;
    if (days && days < 14) return true;
    const weeksMatch = lower.match(/(\d+)\s*week/);
    const weeks = weeksMatch ? extractNumber(weeksMatch[0]) : null;
    if (weeks && weeks < 2) return true;
    return false;
}

/**
 * Generate prompt variants — concise / standard / detailed
 */
function generatePromptVariants(data, template, options) {
    const resolvedOptions = options || {};

    return {
        concise:  generateIntelligentPrompt(data, template, Object.assign({}, resolvedOptions, { outputMode: 'concise' })),
        standard: generateIntelligentPrompt(data, template, resolvedOptions),
        detailed: generateIntelligentPrompt(data, template, Object.assign({}, resolvedOptions, { outputMode: 'detailed' }))
    };
}

// ===== EXPORT =====
if (typeof window !== 'undefined') {
    window.PromptLogic = {
        MODEL_TYPES,
        modelTypeGuidance,
        generateIntelligentPrompt,
        generatePromptVariants,
        categoryRoles,
        promptStyles,
        formatDescriptions,
        buildOpeningBlock,
        buildContextBlock,
        buildProblemBlock,
        buildGoalBlock,
        buildStakeholdersBlock,
        buildToolsBlock,
        buildFinalRequestBlock,
        buildClosingBlock,
        applyConciseMode,
        applyDetailedMode
    };
}
