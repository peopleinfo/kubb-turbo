---
name: MCP Integration
description: Using lazy-dev-mcp for intelligent development automation
---

# MCP Integration Skill

## Overview

The `lazy-dev-mcp` package provides an MCP (Model Context Protocol) server that offers intelligent development automation tools for this monorepo.

## Key Files

- **MCP Package**: `packages/lazy-dev-mcp/`
- **Generated API**: `packages/api/src/gen/`
- **OpenAPI Spec**: `packages/api/openapi.yaml`

## Available Tools

The lazy-dev-mcp server provides these tools:

### 1. `generate_api_hook`

Generate or update API hooks based on endpoint specifications.

**Input:**

```json
{
  "endpoint": "/v1/users",
  "method": "GET",
  "description": "Fetch all users"
}
```

**What it does:**

1. Analyzes the endpoint pattern
2. Updates `packages/api/openapi.yaml`
3. Runs `pnpm codegen`
4. Returns the generated hook name and usage example

### 2. `analyze_payload`

Analyze TypeScript types from generated API code.

**Input:**

```json
{
  "hookName": "useGetCounter"
}
```

**What it does:**

1. Looks up the hook in `packages/api/src/gen/hooks/`
2. Extracts request/response types
3. Returns full TypeScript type definitions

### 3. `scaffold_page`

Create a new page with API integration.

**Input:**

```json
{
  "pagePath": "dashboard",
  "features": ["useGetCounter", "useIncrementCounter"],
  "title": "Dashboard"
}
```

**What it does:**

1. Creates `apps/web/app/{pagePath}/page.tsx`
2. Creates component file with hook integration
3. Adds proper loading/error states
4. Sets up cache invalidation

### 4. `scaffold_component`

Create a reusable component.

**Input:**

```json
{
  "name": "UserCard",
  "type": "client",
  "hooks": ["useGetUser"]
}
```

**What it does:**

1. Creates component in `apps/web/components/`
2. Adds proper imports and hook usage
3. Follows project conventions

### 5. `analyze_openapi`

Get information about the current API spec.

**Input:**

```json
{
  "filter": "counter"
}
```

**What it does:**

1. Parses `packages/api/openapi.yaml`
2. Returns matching endpoints and schemas
3. Shows available hooks for each endpoint

## Using the MCP

### Starting the Server

```bash
cd packages/lazy-dev-mcp
pnpm start
```

### MCP Configuration

Add to your MCP client config:

```json
{
  "mcpServers": {
    "lazy-dev": {
      "command": "node",
      "args": ["packages/lazy-dev-mcp/dist/index.js"],
      "cwd": "/path/to/kubb-turbo"
    }
  }
}
```

## Workflow Examples

### Adding a New API Endpoint

1. Ask MCP to generate hook:

```
generate_api_hook({
  endpoint: "/v1/products",
  method: "GET",
  description: "List all products",
  responseSchema: {
    type: "array",
    items: { "$ref": "#/components/schemas/Product" }
  }
})
```

2. MCP updates OpenAPI spec and runs codegen

3. Ask MCP to scaffold a page:

```
scaffold_page({
  pagePath: "products",
  features: ["useGetProducts"],
  title: "Products"
})
```

### Creating a Feature Page

1. Analyze existing hooks:

```
analyze_payload({ hookName: "useGetCounter" })
```

2. Scaffold the page:

```
scaffold_page({
  pagePath: "counter-dashboard",
  features: ["useGetCounter", "useIncrementCounter", "useResetCounter"],
  title: "Counter Dashboard"
})
```

### Understanding the API

```
analyze_openapi({ filter: "" })  // Get all endpoints
analyze_openapi({ filter: "counter" })  // Get counter-related only
```

## Best Practices

1. **Use analyze before scaffold** - understand what's available
2. **Let MCP run codegen** - it handles the full workflow
3. **Review generated code** - MCP follows conventions but verify
4. **Combine tools** - generate hook → analyze → scaffold page

## Integration with Agents

When an AI agent uses this MCP:

1. **For new API features:**
   - Use `analyze_openapi` to check what exists
   - Use `generate_api_hook` to add endpoints
   - Use `scaffold_page` or `scaffold_component` for UI

2. **For understanding code:**
   - Use `analyze_payload` to understand types
   - Use `analyze_openapi` for endpoint overview

3. **For rapid prototyping:**
   - Combine all tools for end-to-end feature creation
