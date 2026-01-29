---
name: kubb-turbo
description: Complete Turborepo monorepo with Kubb API codegen, MCP server for AI tooling, and type-safe environment management
---

# Kubb-Turbo Project Template

A modern TypeScript monorepo template featuring:
- **Kubb** for OpenAPI codegen with TanStack Query hooks
- **MCP Server** for AI-assisted development tools
- **Type-safe environment** with @t3-oss/env-core
- **Skills management** for AI coding assistants

## Project Structure

```
kubb-turbo/
├── apps/
│   └── nextjs/              # Next.js frontend app
├── packages/
│   ├── api/                 # OpenAPI spec + generated hooks
│   ├── env/                 # Type-safe environment config
│   ├── lazy-dev-mcp/        # MCP server for AI tools
│   ├── typescript-config/   # Shared tsconfig
│   └── ui/                  # Shared UI components
├── .skills/                 # AI coding skills
├── kubb.config.ts           # Kubb codegen config
└── pnpm-workspace.yaml
```

## Quick Start

### 1. Initialize Project

```bash
mkdir my-project && cd my-project
pnpm init
```

### 2. Create pnpm-workspace.yaml

```yaml
packages:
  - 'apps/*'
  - 'packages/*'
```

### 3. Create Root package.json

```json
{
  "name": "my-project",
  "private": true,
  "type": "module",
  "scripts": {
    "dev": "turbo run dev",
    "build": "turbo run build",
    "codegen": "kubb",
    "check-types": "turbo run check-types"
  },
  "devDependencies": {
    "@kubb/cli": "^3.10.1",
    "@kubb/plugin-client": "^3.10.1",
    "@kubb/plugin-oas": "^3.10.1",
    "@kubb/plugin-tanstack-query": "^3.10.1",
    "@kubb/plugin-ts": "^3.10.1",
    "@kubb/plugin-zod": "^3.10.1",
    "tsx": "^4.19.4",
    "turbo": "^2.5.3",
    "typescript": "^5.9.2"
  }
}
```

---

## Package: @repo/api

OpenAPI specification and generated TanStack Query hooks.

### packages/api/package.json

```json
{
  "name": "@repo/api",
  "version": "0.0.0",
  "private": true,
  "type": "module",
  "exports": {
    ".": "./src/gen/index.ts"
  },
  "dependencies": {
    "@tanstack/react-query": "^5.90.20",
    "zod": "^3.24.0"
  },
  "devDependencies": {
    "@repo/typescript-config": "workspace:*",
    "typescript": "^5.9.2"
  }
}
```

### packages/api/openapi.yaml (Example)

```yaml
openapi: 3.0.0
info:
  title: My API
  version: 1.0.0
servers:
  - url: http://localhost:3001
paths:
  /v1/items:
    get:
      operationId: getItems
      summary: Get all items
      responses:
        '200':
          description: OK
          content:
            application/json:
              schema:
                type: array
                items:
                  $ref: '#/components/schemas/Item'
    post:
      operationId: createItem
      summary: Create an item
      requestBody:
        required: true
        content:
          application/json:
            schema:
              $ref: '#/components/schemas/CreateItemRequest'
      responses:
        '200':
          description: OK
          content:
            application/json:
              schema:
                $ref: '#/components/schemas/Item'
components:
  schemas:
    Item:
      type: object
      properties:
        id:
          type: string
        name:
          type: string
        value:
          type: number
      required:
        - id
        - name
    CreateItemRequest:
      type: object
      properties:
        name:
          type: string
        value:
          type: number
      required:
        - name
```

### kubb.config.ts

```typescript
import { defineConfig } from "@kubb/core";
import { pluginOas } from "@kubb/plugin-oas";
import { pluginTs } from "@kubb/plugin-ts";
import { pluginTanstackQuery } from "@kubb/plugin-tanstack-query";
import { pluginClient } from "@kubb/plugin-client";
import { pluginZod } from "@kubb/plugin-zod";

export default defineConfig({
  input: { path: "./packages/api/openapi.yaml" },
  output: { path: "./packages/api/src/gen", clean: true },
  plugins: [
    pluginOas(),
    pluginTs({ output: { path: "./types" } }),
    pluginClient({
      output: { path: "./clients" },
      importPath: "../client.ts",
    }),
    pluginTanstackQuery({
      output: { path: "./hooks" },
      framework: "react",
      client: { importPath: "../client.ts" },
      query: { methods: ["get"] },
      mutation: { methods: ["post", "put", "patch", "delete"] },
    }),
    pluginZod({ output: { path: "./zod" } }),
  ],
});
```

### packages/api/src/client.ts

```typescript
import type { AxiosRequestConfig, AxiosError } from "axios";

export type RequestConfig<TData = unknown> = {
  url?: string;
  method: "GET" | "PUT" | "PATCH" | "POST" | "DELETE";
  params?: object;
  data?: TData;
  headers?: AxiosRequestConfig["headers"];
  baseURL?: string;
};

export const client = async <TData, TError = AxiosError, TVariables = unknown>(
  config: RequestConfig<TVariables>,
): Promise<TData> => {
  const baseURL = config.baseURL || process.env.NEXT_PUBLIC_API_BASE_URL || "";
  const url = `${baseURL}${config.url}`;

  const response = await fetch(url, {
    method: config.method,
    headers: {
      "Content-Type": "application/json",
      ...config.headers,
    },
    body: config.data ? JSON.stringify(config.data) : undefined,
  });

  if (!response.ok) {
    throw new Error(`HTTP ${response.status}: ${response.statusText}`);
  }

  return response.json();
};

export default client;
```

---

## Package: @repo/env

Type-safe environment variables with runtime validation.

### packages/env/package.json

```json
{
  "name": "@repo/env",
  "version": "0.0.0",
  "private": true,
  "type": "module",
  "exports": {
    "./web": "./src/web.ts",
    "./server": "./src/server.ts"
  },
  "dependencies": {
    "@t3-oss/env-core": "^0.13.1",
    "dotenv": "^16.4.7",
    "zod": "^3.24.0"
  },
  "devDependencies": {
    "@repo/typescript-config": "workspace:*",
    "typescript": "^5.9.2"
  }
}
```

### packages/env/src/web.ts

```typescript
import { createEnv } from "@t3-oss/env-core";
import { z } from "zod";

export const env = createEnv({
  server: {
    NODE_ENV: z.enum(["development", "production", "test"]).default("development"),
  },
  client: {
    NEXT_PUBLIC_API_BASE_URL: z.string().url().optional(),
  },
  clientPrefix: "NEXT_PUBLIC_",
  runtimeEnv: process.env,
  emptyStringAsUndefined: true,
});
```

### packages/env/src/server.ts

```typescript
import "dotenv/config";
import { createEnv } from "@t3-oss/env-core";
import { z } from "zod";

export const env = createEnv({
  server: {
    CORS_ORIGIN: z.string().url(),
    NODE_ENV: z.enum(["development", "production", "test"]).default("development"),
  },
  runtimeEnv: process.env,
  emptyStringAsUndefined: true,
});
```

---

## Package: @repo/lazy-dev-mcp

MCP Server providing AI development tools.

### Tools Available

| Tool | Description |
|------|-------------|
| `analyze_openapi` | Analyze OpenAPI spec for endpoints and schemas |
| `generate_api_hook` | Add endpoint to spec and run codegen |
| `analyze_payload` | Get usage examples for hooks |
| `scaffold_page` | Create Next.js page with hooks |
| `scaffold_component` | Create React component |
| `setup_i18n` | Set up i18next internationalization |
| `list_skills` | List installed AI skills (internal + external) |
| `search_skills` | Search for skills on skills.sh |
| `install_skill` | Install skill from skills.sh |
| `update_skills` | Update all installed skills |
| `init_skill` | Create new internal skill |
| `get_skill` | Get full content of an installed skill |

### Resources Available

| Resource | Description |
|----------|-------------|
| `project://info` | Get project structure and available hooks |

### Setup MCP in Claude Desktop

Add to `~/Library/Application Support/Claude/claude_desktop_config.json`:

```json
{
  "mcpServers": {
    "lazy-dev-mcp": {
      "command": "node",
      "args": ["/path/to/packages/lazy-dev-mcp/dist/index.js"]
    }
  }
}
```

---

## App: Next.js (apps/nextjs)

### Using Generated Hooks

```typescript
"use client";

import { useQueryClient } from "@tanstack/react-query";
import { useGetItems, useCreateItem, getItemsQueryKey } from "@repo/api";

export function ItemsPage() {
  const baseURL = process.env.NEXT_PUBLIC_API_BASE_URL;
  const queryClient = useQueryClient();

  // Query hook
  const { data, isLoading, error } = useGetItems({
    client: { baseURL },
    query: { enabled: !!baseURL },
  });

  // Mutation hook
  const createItem = useCreateItem({
    client: { baseURL },
    mutation: {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getItemsQueryKey() });
      },
    },
  });

  if (isLoading) return <div>Loading...</div>;
  if (error) return <div>Error: {error.message}</div>;

  return (
    <div>
      <h1>Items</h1>
      <ul>
        {data?.map((item) => (
          <li key={item.id}>{item.name}</li>
        ))}
      </ul>
      <button
        onClick={() => createItem.mutate({ data: { name: "New Item" } })}
        disabled={createItem.isPending}
      >
        {createItem.isPending ? "Creating..." : "Add Item"}
      </button>
    </div>
  );
}
```

---

## Testing Setup

### packages/lazy-dev-mcp/vitest.config.ts

```typescript
import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    globals: true,
    environment: "node",
    include: ["tests/**/*.test.ts"],
    setupFiles: ["tests/setup.ts"],
    coverage: {
      provider: "v8",
      reporter: ["text", "json", "html"],
      include: ["src/**/*.ts"],
      exclude: ["src/index.ts"],
    },
  },
});
```

### Test Structure

```
tests/
├── setup.ts           # Common test configuration
├── tools/
│   ├── analyze-openapi.test.ts
│   ├── generate-api-hook.test.ts
│   └── scaffold-page.test.ts
└── utils/
    └── project-info.test.ts
```

---

## Development Workflow

### 1. Define API in OpenAPI

Edit `packages/api/openapi.yaml` to add new endpoints.

### 2. Generate Hooks

```bash
pnpm codegen
```

### 3. Use in Frontend

```typescript
import { useMyNewHook } from "@repo/api";
```

### 4. Run Dev Servers

```bash
pnpm dev
```

---

## Key Patterns

### Hook Usage Pattern

```typescript
// Query (GET)
const { data, isLoading, error, refetch } = useGetX({
  client: { baseURL },
  query: { enabled: !!baseURL },
});

// Mutation (POST/PUT/DELETE)
const mutation = useCreateX({
  client: { baseURL },
  mutation: {
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: getXQueryKey() });
    },
  },
});
mutation.mutate({ data: payload });
```

### Component Pattern

```typescript
"use client";

import { cn } from "@/lib/utils";

export interface MyComponentProps {
  className?: string;
  children?: React.ReactNode;
}

export function MyComponent({ className, children }: MyComponentProps) {
  return (
    <div className={cn("rounded-xl border p-4", className)}>
      {children}
    </div>
  );
}
```

---

## Commands Reference

| Command | Description |
|---------|-------------|
| `pnpm dev` | Start all dev servers |
| `pnpm build` | Build all packages |
| `pnpm codegen` | Generate API hooks from OpenAPI |
| `pnpm check-types` | Type-check all packages |
| `pnpm --filter <pkg> test` | Run tests for a package |

---

## Files to Create for New Project

1. `pnpm-workspace.yaml`
2. `package.json` (root)
3. `kubb.config.ts`
4. `packages/api/package.json`
5. `packages/api/openapi.yaml`
6. `packages/api/src/client.ts`
7. `packages/env/package.json`
8. `packages/env/src/web.ts`
9. `packages/typescript-config/package.json`
10. `packages/typescript-config/base.json`
11. `apps/nextjs/` (use create-next-app)

Then run `pnpm install && pnpm codegen` to generate hooks.
