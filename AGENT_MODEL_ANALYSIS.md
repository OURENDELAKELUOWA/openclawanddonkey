# Agent Model Configuration Analysis

## Question 1: Can different agents be configured with different LLMs?

**Yes, fully supported.** Each agent in the `agents.list[]` array can override the global default model via its own `model` field.

### Type Definition (`src/config/types.agents.ts:12-19`)

```typescript
export type AgentModelConfig =
  | string                              // Shorthand: "provider/model"
  | {
      primary?: string;                // Primary model
      fallbacks?: string[];             // Fallback model list
    };
```

### Configuration Example

```jsonc
{
  "agents": {
    "defaults": {
      "model": { "primary": "anthropic/claude-opus-4-6" }
    },
    "list": [
      { "id": "main" },                                      // Uses global default
      { "id": "researcher", "model": "openai/gpt-5.2" },    // Uses OpenAI
      {
        "id": "writer",
        "model": {
          "primary": "minimax/MiniMax-M2.1",
          "fallbacks": ["anthropic/claude-sonnet-4-5"]
        }
      }
    ]
  }
}
```

### Resolution Logic (`src/agents/agent-scope.ts:139-149`)

`resolveAgentModelPrimary()` extracts the per-agent primary model. If not set, the system falls back to `agents.defaults.model.primary`.

Each agent can also define its own fallback chain via `resolveAgentModelFallbacksOverride()` (`src/agents/agent-scope.ts:151-164`).

---

## Question 2: Can a single agent use multiple LLMs? How to switch?

**Yes, via four mechanisms:**

### A. User Directive `/model` (Runtime Switch)

Users can switch models mid-conversation:
- `/model anthropic/claude-sonnet-4-5` - switch to specific model
- `/model GPT` - fuzzy match to best GPT model
- `/model status` - view current model details

Implementation: `src/auto-reply/reply/directive-handling.model.ts`
Session override storage: `src/auto-reply/reply/model-selection.ts:129-152`

### B. Automatic Fallback Chain

When the primary model fails, the system automatically tries fallbacks.

Implementation: `src/agents/model-fallback.ts:207-319` (`runWithModelFallback()`)

Fallback order:
1. Current primary model
2. Agent-level fallbacks (if configured)
3. Global fallbacks (`agents.defaults.model.fallbacks`)
4. Global default primary

### C. Sub-Agent Model Assignment

Parent agents can spawn sub-agents with different models via `sessions_spawn`.

Implementation: `src/agents/tools/sessions-spawn-tool.ts:171-174`

Resolution priority:
1. Explicit `model` parameter in the tool call
2. Per-agent subagent model (`agents.list[].subagents.model`)
3. Global subagent default (`agents.defaults.subagents.model`)

### D. Separate Image Model

A dedicated image model pipeline runs independently for vision tasks.

Implementation: `src/agents/model-fallback.ts:321-394` (`runWithImageModelFallback()`)

---

## Key Source Files

| File | Purpose |
|------|---------|
| `src/config/types.agents.ts` | AgentConfig, AgentModelConfig type definitions |
| `src/agents/agent-scope.ts` | Per-agent config & model resolution |
| `src/agents/model-fallback.ts` | Fallback logic with auth rotation |
| `src/agents/model-selection.ts` | Model ref parsing, alias resolution |
| `src/auto-reply/reply/model-selection.ts` | Session model state, fuzzy matching |
| `src/auto-reply/reply/directive-handling.model.ts` | `/model` directive handling |
| `src/agents/tools/sessions-spawn-tool.ts` | Sub-agent model assignment |
