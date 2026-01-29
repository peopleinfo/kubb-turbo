# Agent Setup Guide

This document provides a comprehensive overview of the AI agent configuration and starter template status.

---

## Build & Quality

| Check          | Status                  |
| -------------- | ----------------------- |
| `pnpm build`   | ✅ All 3 packages built |
| `pnpm lint`    | ✅ No warnings          |
| `pnpm codegen` | ✅ 30 files generated   |

---

## Core Files

| File         | Status      | Purpose                                    |
| ------------ | ----------- | ------------------------------------------ |
| `AGENTS.md`  | ✅          | Universal AI agent context (auto-detected) |
| `SKILL.md`   | ✅          | Project skill with frontmatter             |
| `README.md`  | ✅          | Human documentation                        |
| `.skills/`   | ✅ 4 skills | Task-specific guides                       |
| `.gitignore` | ✅          | All AI IDE folders ignored                 |

---

## Kubb Automation

| Component                   | Status                                  |
| --------------------------- | --------------------------------------- |
| `kubb.config.ts`            | ✅ Configured for OpenAPI → React Query |
| `packages/api/openapi.yaml` | ✅ Counter API spec                     |
| `packages/api/src/gen/`     | ✅ Auto-generated hooks & types         |
| `pnpm codegen`              | ✅ One command regenerates all          |

---

## API Server

| Feature                   | Status |
| ------------------------- | ------ |
| Express.js 5              | ✅     |
| Persistent storage (conf) | ✅     |
| All OpenAPI endpoints     | ✅     |
| `pnpm api` command        | ✅     |

---

## Key Features for Your Team

### Lazy/Smart Development

- Edit `openapi.yaml` → `pnpm codegen` → hooks ready
- No manual TypeScript writing for API calls
- 30+ files generated automatically

### Universal AI Support

- Works with Claude, Cursor, Copilot, Gemini, Trae, etc.
- No IDE-specific config needed
- Skills linked directly in `AGENTS.md`

### Best Practices

- Monorepo structure with clear separation
- Type-safe end-to-end
- Generated code is never manually edited
- Clear rules in `AGENTS.md`

---

## What Team Members Do

```bash
# 1. Clone & install
git clone <repo>
pnpm install

# 2. (Optional) Install AI skills
npx skills add upstash/context7@documentation-lookup -y

# 3. Start development
pnpm api    # Terminal 1
pnpm web    # Terminal 2

# 4. When adding API endpoints
# Edit openapi.yaml → pnpm codegen → use hooks
```

---

## Skills System

### Local Skills (tracked in git)

Located in `.skills/`:

- `api-development.md` - OpenAPI and Kubb codegen
- `frontend-development.md` - React components and pages
- `mcp-integration.md` - MCP tools
- `codegen.md` - Kubb workflow

### Remote Skills (via npx skills)

```bash
# Install a skill
npx skills add upstash/context7@documentation-lookup -y

# List installed skills
npx skills list

# Find more skills
npx skills find <query>

# Update all skills
npx skills update
```

---

## MCP Configuration (Optional)

For agents that support MCP (Cursor, Claude, etc.):

```json
{
  "mcpServers": {
    "context7": {
      "command": "npx",
      "args": ["-y", "@upstash/context7-mcp"]
    },
    "lazy-dev": {
      "command": "node",
      "args": ["packages/lazy-dev-mcp/dist/index.js"]
    }
  }
}
```

---

**The starter is ready! 🚀**
