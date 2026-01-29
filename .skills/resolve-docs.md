---
name: resolve-docs
description: Use Context7 MCP for library documentation, API references, and setup instructions
---

# Context7 MCP Documentation Resolver

> **Always Apply:** This skill should be used whenever library documentation, API references, or setup instructions are needed.

## Overview

Use Context7 MCP (`mcp_context7_query-docs`) to retrieve up-to-date documentation for any library without searching the web.

## Usage

### 1. Direct Library ID

If you know the library ID, use it directly:

```
use library /vercel/next.js for docs
use library /supabase/supabase for API reference
use library /tanstack/query for React Query docs
```

### 2. Resolve Library First

If unsure of the exact ID, first resolve it:

```javascript
// First: Find the library ID
mcp_context7_resolve-library-id({
  libraryName: "next.js",
  query: "How to set up middleware"
})

// Then: Query the docs
mcp_context7_query-docs({
  libraryId: "/vercel/next.js",
  query: "How to set up middleware"
})
```

### 3. Specify Version

For specific versions, include the version in your query:

```
How do I set up Next.js 14 middleware? use context7
```

Context7 will automatically match the appropriate version.

## Common Library IDs

| Library | Context7 ID |
|---------|-------------|
| **Kubb** | `/kubb-labs/kubb` |
| Next.js | `/vercel/next.js` |
| React | `/facebook/react` |
| TanStack Query | `/tanstack/query` |
| Supabase | `/supabase/supabase` |
| Prisma | `/prisma/prisma` |
| Tailwind CSS | `/tailwindlabs/tailwindcss` |
| TypeScript | `/microsoft/typescript` |
| Zod | `/colinhacks/zod` |
| i18next | `/i18next/i18next` |
| Zustand | `/pmndrs/zustand` |
| Kubb Fabric | `/kubb-labs/fabric` |

## When to Use

- **Setup/Configuration** - Setting up new libraries or features
- **API Reference** - Understanding function signatures and options
- **Best Practices** - Learning recommended patterns
- **Error Resolution** - Debugging library-specific issues
- **Migration** - Upgrading between versions

## Example Workflow

1. **Need to add i18n to Next.js:**
   ```
   Query Context7 for /i18next/i18next setup with Next.js App Router
   ```

2. **Debugging TanStack Query:**
   ```
   Query Context7 for /tanstack/query mutation error handling
   ```

3. **Setting up Supabase Auth:**
   ```
   Query Context7 for /supabase/supabase authentication setup
   ```

## Best Practices

1. **Be specific** - Include context about what you're trying to do
2. **Mention framework** - Specify if using Next.js, React, etc.
3. **Include version** - If you need docs for a specific version
4. **Check first** - Before searching the web, try Context7