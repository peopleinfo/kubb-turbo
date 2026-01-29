---
name: Frontend Development
description: React components, hooks usage, and page creation in the Next.js web app
---

# Frontend Development Skill

## Overview

This skill covers building React components and pages in the `apps/web` Next.js application, using generated API hooks and Zustand stores.

## Key Directories

```
apps/web/
├── app/                    # Next.js App Router pages
│   ├── layout.tsx         # Root layout with providers
│   ├── page.tsx           # Home page
│   ├── providers.tsx      # React Query provider
│   └── globals.css        # Global styles
├── components/
│   └── ui/                # shadcn-style components
├── store/                 # Zustand stores
└── lib/
    └── utils.ts           # Utility functions (cn, etc.)
```

## Using Generated API Hooks

### Query Hooks (GET requests)

```typescript
'use client'

import { useGetCounter } from '@repo/api'

export function CounterDisplay() {
  const baseURL = process.env.NEXT_PUBLIC_API_BASE_URL

  const { data, isLoading, error } = useGetCounter({
    query: { enabled: Boolean(baseURL) },
    client: { baseURL },
  })

  if (isLoading) return <div>Loading...</div>
  if (error) return <div>Error: {error.message}</div>

  return <div>Count: {data?.count}</div>
}
```

### Mutation Hooks (POST/PUT/DELETE)

```typescript
'use client'

import { useQueryClient } from '@tanstack/react-query'
import { useIncrementCounter, getCounterQueryKey } from '@repo/api'

export function IncrementButton() {
  const queryClient = useQueryClient()
  const baseURL = process.env.NEXT_PUBLIC_API_BASE_URL

  const increment = useIncrementCounter({
    client: { baseURL },
    mutation: {
      onSuccess: () => {
        // Invalidate cache to refetch
        queryClient.invalidateQueries({
          queryKey: getCounterQueryKey()
        })
      },
    },
  })

  return (
    <button
      onClick={() => increment.mutate({ data: { amount: 1 } })}
      disabled={increment.isPending}
    >
      {increment.isPending ? 'Loading...' : 'Increment'}
    </button>
  )
}
```

## Component Patterns

### Client Component with API

```typescript
'use client'

import { useMemo } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { useGetData, useUpdateData, getDataQueryKey } from '@repo/api'
import { useLocalStore } from '@/store/local'
import { Button } from '@/components/ui/button'

export function DataCard() {
  const queryClient = useQueryClient()
  const baseURL = useMemo(() => process.env.NEXT_PUBLIC_API_BASE_URL, [])
  const apiEnabled = Boolean(baseURL)

  // Local state
  const localValue = useLocalStore((s) => s.value)
  const setLocalValue = useLocalStore((s) => s.setValue)

  // API query
  const query = useGetData({
    query: { enabled: apiEnabled },
    client: { baseURL },
  })

  // API mutation
  const mutation = useUpdateData({
    client: { baseURL },
    mutation: {
      onSuccess: (data) => {
        setLocalValue(data.value)
        queryClient.invalidateQueries({ queryKey: getDataQueryKey() })
      },
    },
  })

  // Display value: prefer API when connected
  const displayValue = apiEnabled && query.data
    ? query.data.value
    : localValue

  return (
    <div className="rounded-xl border border-zinc-200 p-6">
      <h2 className="text-xl font-semibold">Data Card</h2>
      <p className="text-3xl font-bold">{displayValue}</p>
      <Button
        onClick={() => mutation.mutate({ data: { value: displayValue + 1 } })}
        disabled={mutation.isPending}
      >
        Update
      </Button>
    </div>
  )
}
```

### Page Structure

```typescript
// app/my-page/page.tsx
import { MyComponent } from './my-component'

export default function MyPage() {
  return (
    <main className="min-h-screen bg-white p-6 text-zinc-900">
      <div className="mx-auto max-w-5xl">
        <h1 className="text-3xl font-bold mb-6">My Page</h1>
        <MyComponent />
      </div>
    </main>
  )
}
```

## UI Components

### Using Button

```typescript
import { Button } from '@/components/ui/button'

<Button variant="default">Primary</Button>
<Button variant="secondary">Secondary</Button>
<Button variant="outline">Outline</Button>
<Button variant="destructive">Delete</Button>
<Button variant="ghost">Ghost</Button>

<Button size="sm">Small</Button>
<Button size="default">Default</Button>
<Button size="lg">Large</Button>
```

### Class Merging with cn()

```typescript
import { cn } from '@/lib/utils'

function MyComponent({ className, isActive }) {
  return (
    <div className={cn(
      "base-classes rounded-lg p-4",
      isActive && "bg-blue-500 text-white",
      className
    )}>
      Content
    </div>
  )
}
```

## Common Patterns

### Loading States

```typescript
const isLoading =
  query.isLoading ||
  mutation1.isPending ||
  mutation2.isPending

return (
  <div className={isLoading ? "opacity-50 pointer-events-none" : ""}>
    {/* content */}
  </div>
)
```

### Error Handling

```typescript
if (query.error) {
  return (
    <div className="rounded-lg bg-red-50 p-4 text-red-700">
      <p className="font-medium">Error</p>
      <p className="text-sm">{query.error.message}</p>
    </div>
  )
}
```

### Conditional API Usage

```typescript
const baseURL = process.env.NEXT_PUBLIC_API_BASE_URL;
const apiEnabled = Boolean(baseURL);

// Use API when available, fallback to local
const handleAction = () => {
  if (apiEnabled) {
    mutation.mutate({ data: payload });
  } else {
    localAction(payload);
  }
};
```

## File Naming

| Type              | Convention                 | Example                |
| ----------------- | -------------------------- | ---------------------- |
| Pages             | `page.tsx` in route folder | `app/counter/page.tsx` |
| Client Components | kebab-case                 | `counter-card.tsx`     |
| Server Components | kebab-case                 | `header.tsx`           |
| Stores            | kebab-case                 | `counter.ts`           |

## Tips

1. **Always add `'use client'`** for components using hooks or state
2. **Use `useMemo`** for stable references to env vars
3. **Sync local state with API** in mutation `onSuccess`
4. **Use `queryKey` exports** for cache invalidation
5. **Prefer composition** over deep component trees
