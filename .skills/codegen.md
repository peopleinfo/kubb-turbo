---
name: Code Generation
description: Kubb workflow and code generation best practices
---

# Code Generation Skill

## Overview

This skill covers the Kubb code generation workflow for generating TypeScript types, Axios clients, and React Query hooks from OpenAPI specifications.

## Key Files

- **Kubb Config**: `kubb.config.ts`
- **OpenAPI Input**: `packages/api/openapi.yaml`
- **Generated Output**: `packages/api/src/gen/`

## Kubb Configuration

```typescript
// kubb.config.ts
import { defineConfig } from "@kubb/core";
import { pluginOas } from "@kubb/plugin-oas";
import { pluginTs } from "@kubb/plugin-ts";
import { pluginClient } from "@kubb/plugin-client";
import { pluginReactQuery } from "@kubb/plugin-react-query";

export default defineConfig({
  input: {
    path: "./packages/api/openapi.yaml",
  },
  output: {
    path: "./packages/api/src/gen",
    clean: true, // Clean directory before generation
  },
  plugins: [
    pluginOas({
      generators: [],
    }),
    pluginTs(), // TypeScript types
    pluginClient({
      client: "axios", // Axios HTTP clients
    }),
    pluginReactQuery(), // React Query hooks
  ],
});
```

## Generation Workflow

### 1. Edit OpenAPI Spec

```bash
# Edit the specification
code packages/api/openapi.yaml
```

### 2. Run Code Generation

```bash
pnpm codegen
```

### 3. Verify Generated Code

```bash
# Check for type errors
pnpm check-types

# Ensure build passes
pnpm build
```

## Generated Output Structure

```
packages/api/src/gen/
├── .kubb/              # Kubb metadata
├── clients/            # Axios client functions
│   ├── getCounter.ts
│   ├── incrementCounter.ts
│   └── ...
├── hooks/              # React Query hooks
│   ├── useGetCounter.ts
│   ├── useGetCounterSuspense.ts
│   ├── useIncrementCounter.ts
│   └── ...
├── types/              # TypeScript types
│   ├── CounterResponse.ts
│   ├── CounterDeltaRequest.ts
│   └── ...
└── index.ts            # Barrel exports
```

## Generated Code Types

### Client Functions

```typescript
// Generated: packages/api/src/gen/clients/getCounter.ts
export async function getCounter(
  options?: Options,
): Promise<GetCounterQueryResponse> {
  // Axios implementation
}
```

### Query Hooks (GET)

```typescript
// Generated: packages/api/src/gen/hooks/useGetCounter.ts
export function useGetCounter(options?: Options) {
  return useQuery({
    queryKey: getCounterQueryKey(),
    queryFn: () => getCounter(options?.client),
    ...options?.query,
  })
}

// Also exports
export const getCounterQueryKey = () => ['getCounter']
export const getCounterQueryOptions = (options) => ({ ... })
```

### Mutation Hooks (POST/PUT/DELETE)

```typescript
// Generated: packages/api/src/gen/hooks/useIncrementCounter.ts
export function useIncrementCounter(options?: Options) {
  return useMutation({
    mutationKey: incrementCounterMutationKey(),
    mutationFn: (data) => incrementCounter(data, options?.client),
    ...options?.mutation,
  })
}

// Also exports
export const incrementCounterMutationKey = () => ['incrementCounter']
export const incrementCounterMutationOptions = (options) => ({ ... })
```

### TypeScript Types

```typescript
// Generated: packages/api/src/gen/types/CounterResponse.ts
export type CounterResponse = {
  count: number;
  updatedAt: string;
};
```

## Using Generated Code

### Import from Package

```typescript
// Via barrel export
import {
  useGetCounter,
  useIncrementCounter,
  getCounterQueryKey,
  type CounterResponse,
} from "@repo/api";

// Or directly
import { useGetCounter } from "@repo/api/gen/hooks/useGetCounter";
```

### In Components

```typescript
'use client'

import { useQueryClient } from '@tanstack/react-query'
import {
  useGetCounter,
  useIncrementCounter,
  getCounterQueryKey
} from '@repo/api'

function Counter() {
  const queryClient = useQueryClient()
  const baseURL = process.env.NEXT_PUBLIC_API_BASE_URL

  const query = useGetCounter({
    query: { enabled: Boolean(baseURL) },
    client: { baseURL },
  })

  const increment = useIncrementCounter({
    client: { baseURL },
    mutation: {
      onSuccess: () => {
        queryClient.invalidateQueries({
          queryKey: getCounterQueryKey()
        })
      },
    },
  })

  return (
    <div>
      <span>{query.data?.count}</span>
      <button onClick={() => increment.mutate({ data: { amount: 1 } })}>
        +1
      </button>
    </div>
  )
}
```

## Common Issues

### "Module not found"

```bash
# Regenerate code
pnpm codegen

# Check package exports in packages/api/package.json
```

### Type Mismatches

1. Check OpenAPI spec for typos
2. Ensure `required` arrays are correct
3. Run `pnpm codegen` again

### Build Failures After Codegen

```bash
# Full rebuild
pnpm build --force
```

## Tips

1. **Never edit generated files** - changes will be overwritten
2. **Run codegen after any OpenAPI change**
3. **Use query key exports** for cache invalidation
4. **Check generated index.ts** for available exports
5. **Use Suspense hooks** for SSR-compatible queries
