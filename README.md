# Starter Counter Turbo

A production-ready **pnpm + Turborepo** monorepo with **end-to-end code generation**.

## The Magic ✨

```text
TypeScript Controllers → OpenAPI → React Query Hooks
        (you edit)      (generated)    (generated)
```

**One command generates everything:** `pnpm codegen`

## Features

- 🔄 **End-to-end codegen** - TypeScript → OpenAPI → hooks
- ⚡ **tsoa** - TypeScript decorators generate OpenAPI
- 🚀 **Kubb** - OpenAPI generates React Query hooks
- 🎨 **Next.js frontend** - App Router with generated hooks
- 🤖 **AI agent ready** - Universal skills support

## Quick Start

```bash
# Install dependencies
pnpm install

# Generate all code
pnpm codegen

# Start API server (Terminal 1)
pnpm api

# Start web app (Terminal 2)
pnpm web

# Open http://localhost:3000
```

## Project Structure

```text
├── apps/
│   ├── web/                    # Next.js frontend
│   └── docs/                   # Documentation site
├── packages/
│   ├── api/
│   │   ├── src/
│   │   │   ├── controllers/    # tsoa controllers (YOU EDIT)
│   │   │   ├── types.ts        # TypeScript types (YOU EDIT)
│   │   │   ├── app.ts          # Express app
│   │   │   ├── generated/      # tsoa routes (generated)
│   │   │   └── gen/            # Kubb hooks (generated)
│   │   └── openapi.yaml        # Generated from controllers
│   ├── lazy-dev-mcp/           # MCP server for dev automation
│   └── ui/                     # Shared UI components
├── .skills/                    # Project skills for AI agents
├── AGENTS.md                   # AI agent context
└── SKILL.md                    # Project skill definition
```

## Commands

| Command        | Description                  |
| -------------- | ---------------------------- |
| `pnpm dev`     | Run all apps in dev mode     |
| `pnpm web`     | Run web app only             |
| `pnpm api`     | Run API server only          |
| `pnpm codegen` | **Generate OpenAPI + hooks** |
| `pnpm build`   | Build all packages           |
| `pnpm lint`    | Lint with Biome              |
| `pnpm format`  | Format with Biome            |
| `pnpm check`   | Lint + format check          |

## Development Workflow

### Adding an API Endpoint

1. **Edit controller** - Add method to `packages/api/src/controllers/`
2. **Run codegen** - `pnpm codegen`
3. **Use hook** - `import { useNewEndpoint } from '@repo/api'`

### Example

```typescript
// 1. Add to controller
@Post("double")
public async doubleCounter(): Promise<CounterResponse> {
  const current = store.get("counter");
  return updateCounter(current.count * 2);
}

// 2. Run: pnpm codegen

// 3. Use in component
import { useDoubleCounter } from "@repo/api";

function MyComponent() {
  const { mutate: doubleIt } = useDoubleCounter();
  return <button onClick={() => doubleIt({})}>Double</button>;
}
```

## Environment Setup

Create `apps/web/.env.local`:

```env
NEXT_PUBLIC_API_BASE_URL=http://localhost:3001
```

## AI Agent Setup

This project supports AI coding assistants. See `AGENTS.md` for context.

### Skills Architecture

All skills are stored in `.skills/` as the **single source of truth**. Each team member syncs to their IDE:

```text
.skills/                   # ← All skills here (committed to git)
    ├── api-development.md
    ├── biome/
    └── ...

.gemini/skills/           # ← Symlinks for Gemini
.cursor/skills/           # ← Symlinks for Cursor
.claude/skills/           # ← Symlinks for Claude Code
```

### Sync Skills to Your IDE

```bash
# Choose your IDE/CLI
pnpm skill2agent gemini    # For Gemini
pnpm skill2agent cursor    # For Cursor  
pnpm skill2agent claude    # For Claude Code
pnpm skill2agent copilot   # For GitHub Copilot

# Check sync status
pnpm skills:status
```

### Install New Skills

```bash
# Install from skills.sh (using built-in CLI)
npx skills add vercel-labs/agent-skills --skill pr-review

# Install from Context7
npx ctx7 skills install /upstash/context7 documentation-lookup

# Move installed skills to universal .skills/ folder
pnpm skills:update

# Then sync to your IDE
pnpm skill2agent gemini
```

### Skill Commands

| Command              | Description                              |
| -------------------- | ---------------------------------------- |
| `pnpm skill2agent <agent>` | Sync skills to your IDE folder    |
| `pnpm skills:list`   | List all installed skills                |
| `pnpm skills:status` | Check symlink status for all agents      |
| `pnpm skills:update` | Update skills from sources               |

Skills are installed to `.skills/` and provide project-specific context to AI agents.

## Packages

| Package            | Export                | Description         |
| ------------------ | --------------------- | ------------------- |
| `@repo/api`        | `useGetCounter`, etc. | Generated API hooks |
| `@repo/api/server` | `app`                 | Express app         |
| `@repo/ui`         | `Button`, etc.        | UI components       |

## Tech Stack

- **Runtime**: Node.js 18+
- **Package Manager**: pnpm
- **Monorepo**: Turborepo
- **Frontend**: Next.js 16, React 19
- **API**: Express.js 5

**Code Generation:**

- **tsoa**: TypeScript → OpenAPI
- **Kubb**: OpenAPI → React Query hooks

## Links

### Code Generation

- [tsoa](https://tsoa-community.github.io/docs/) - TypeScript decorators → OpenAPI
- [Kubb](https://kubb.dev) - OpenAPI → React Query hooks
- [OpenAPI](https://swagger.io/specification/) - API specification standard

### Frontend

- [React](https://react.dev) - UI library
- [Next.js](https://nextjs.org/docs) - React framework
- [TanStack Query](https://tanstack.com/query) - Async state management
- [Zustand](https://zustand-demo.pmnd.rs/) - Lightweight state management

### Backend

- [Express.js](https://expressjs.com) - Node.js web framework
- [Axios](https://axios-http.com) - HTTP client

### Tooling

- [Turborepo](https://turbo.build/repo/docs) - Monorepo build system
- [pnpm](https://pnpm.io) - Fast, disk-efficient package manager
- [Biome](https://biomejs.dev) - Fast linter and formatter
- [TypeScript](https://www.typescriptlang.org/docs/) - Type-safe JavaScript

### AI Integration

- [skills.sh](https://skills.sh) - Universal agent skills
- [Model Context Protocol](https://modelcontextprotocol.io) - AI tool integration

## Can inspired 
https://www.chatprd.ai/product/features/write-prd