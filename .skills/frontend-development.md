---
name: Frontend Development
description: React components, hooks usage, and page creation in the Next.js web app
---

# Frontend Development Skill

## Overview

This skill covers building React components and pages in the `apps/web` Next.js application, using generated API hooks and Zustand stores.

## Key Directories

```text
apps/web/
├── app/                    # Next.js App Router pages
│   ├── layout.tsx         # Root layout with providers
│   ├── page.tsx           # Home page
│   ├── providers.tsx      # React Query provider
│   └── globals.css        # Global styles
├── components/
│   └── ui/                # shadcn-style components
├── store/                 # Zustand stores
│   ├── app.ts            # App-wide state (theme, etc.)
│   └── counter.ts        # Counter state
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

## Zustand Stores

### Counter Store

```typescript
// store/counter.ts
import { useCounterStore, useCounterConfig } from '@/store/counter'

function Counter() {
  // Get state
  const count = useCounterStore((s) => s.count)
  const config = useCounterConfig()

  // Get actions
  const inc = useCounterStore((s) => s.inc)
  const dec = useCounterStore((s) => s.dec)
  const reset = useCounterStore((s) => s.reset)
  const syncFromApi = useCounterStore((s) => s.syncFromApi)

  return (
    <div>
      <span>{count}</span>
      <button onClick={inc}>+{config.step}</button>
    </div>
  )
}
```

### App Store (Theme)

```typescript
// store/app.ts
import { useAppStore, useDarkMode, useThemeMode } from '@/store/app'

function ThemeToggle() {
  const isDarkMode = useDarkMode()
  const themeMode = useThemeMode()
  const { toggleDarkMode, setThemeMode } = useAppStore()

  return (
    <div>
      <button onClick={toggleDarkMode}>
        {isDarkMode ? '🌙' : '☀️'}
      </button>
      <select value={themeMode} onChange={(e) => setThemeMode(e.target.value)}>
        <option value="light">Light</option>
        <option value="dark">Dark</option>
        <option value="system">System</option>
      </select>
    </div>
  )
}
```

## Component Patterns

### Client Component with API + Local State

```typescript
'use client'

import { useMemo, useCallback, useEffect } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { useGetCounter, useIncrementCounter, getCounterQueryKey } from '@repo/api'
import { useCounterStore, useCounterConfig } from '@/store/counter'
import { Button } from '@/components/ui/button'

export function CounterCard() {
  const queryClient = useQueryClient()
  const baseURL = useMemo(() => process.env.NEXT_PUBLIC_API_BASE_URL, [])
  const apiEnabled = Boolean(baseURL)

  // Local Zustand store
  const count = useCounterStore((s) => s.count)
  const localInc = useCounterStore((s) => s.inc)
  const syncFromApi = useCounterStore((s) => s.syncFromApi)
  const config = useCounterConfig()

  // API query
  const counterQuery = useGetCounter({
    query: { enabled: apiEnabled },
    client: { baseURL },
  })

  // API mutation
  const incrementMutation = useIncrementCounter({
    client: { baseURL },
    mutation: {
      onSuccess: (data) => {
        syncFromApi(data.count, data.updatedAt)
        queryClient.invalidateQueries({ queryKey: getCounterQueryKey() })
      },
    },
  })

  // Sync from API on load
  useEffect(() => {
    if (counterQuery.data) {
      syncFromApi(counterQuery.data.count, counterQuery.data.updatedAt)
    }
  }, [counterQuery.data, syncFromApi])

  // Use API when available, fallback to local
  const handleIncrement = useCallback(() => {
    if (apiEnabled) {
      incrementMutation.mutate({ data: { amount: config.step } })
    } else {
      localInc()
    }
  }, [apiEnabled, incrementMutation, config.step, localInc])

  // Display value: prefer API when connected
  const displayCount = apiEnabled && counterQuery.data
    ? counterQuery.data.count
    : count

  return (
    <div className="rounded-xl border border-zinc-200 p-6">
      <h2 className="text-xl font-semibold">Counter</h2>
      <p className="text-5xl font-bold">{displayCount}</p>
      <Button onClick={handleIncrement}>+{config.step}</Button>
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
| Stores            | kebab-case                 | `counter.ts`, `app.ts` |

## Tips

1. **Always add `'use client'`** for components using hooks or state
2. **Use `useMemo`** for stable references to env vars
3. **Sync local state with API** in mutation `onSuccess`
4. **Use `queryKey` exports** for cache invalidation
5. **Prefer composition** over deep component trees
6. **Use `useCallback`** for handlers passed to children
7. **Check `@repo/api` exports** for available hooks
