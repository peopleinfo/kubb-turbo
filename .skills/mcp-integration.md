---
name: MCP Integration
description: Using lazy-dev-mcp for intelligent development automation
---

# MCP Integration Skill

## Overview

The `lazy-dev-mcp` package provides an MCP (Model Context Protocol) server that offers intelligent development automation tools for this monorepo.

## Key Files

- **MCP Package**: `packages/lazy-dev-mcp/`
- **Controllers**: `packages/api/src/controllers/` (source of truth)
- **Types**: `packages/api/src/types.ts` (source of truth)
- **Generated Code**: `packages/api/src/gen/`

## Available Tools

The lazy-dev-mcp server provides these tools:

### 1. `analyze_openapi`

Analyze the OpenAPI specification to understand available endpoints and schemas.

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

**Use cases:**

- Explore what endpoints exist before adding new ones
- Find hook names to use in frontend code
- Understand the API structure

### 2. `analyze_payload`

Analyze TypeScript types for a generated hook.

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

**Use cases:**

- Understand what data a hook returns
- Find request body shape for mutations
- Debug type issues

### 3. `scaffold_page`

Create a new page with API integration.

**Input:**

```json
{
  "pagePath": "dashboard",
  "title": "Dashboard",
  "features": ["useGetCounter", "useIncrementCounter"],
  "includeStore": true
}
```

**What it does:**

1. Creates `apps/web/app/{pagePath}/page.tsx`
2. Creates component file with hook integration
3. Adds proper loading/error states
4. Sets up cache invalidation
5. Optionally includes Zustand store

### 4. `scaffold_component`

Create a reusable React component.

**Input:**

```json
{
  "name": "UserCard",
  "type": "client",
  "hooks": ["useGetUser"],
  "props": [
    { "name": "userId", "type": "string" },
    { "name": "className", "type": "string", "optional": true }
  ]
}
```

**What it does:**

1. Creates component in `apps/web/components/`
2. Adds proper imports and hook usage
3. Follows project conventions

### 5. `generate_api_hook`

> ⚠️ **Note:** This tool modifies `openapi.yaml` directly. However, the project uses **tsoa controllers** as the source of truth. For new endpoints, prefer creating controllers manually.

Generate or update an API endpoint in the OpenAPI spec.

**Input:**

```json
{
  "endpoint": "/v1/users",
  "method": "GET",
  "operationId": "getUsers",
  "summary": "List all users",
  "responseSchema": {
    "type": "array",
    "items": { "$ref": "#/components/schemas/UserResponse" }
  }
}
```

**Recommended workflow instead:**

1. Create controller in `packages/api/src/controllers/`
2. Add types in `packages/api/src/types.ts`
3. Run `pnpm codegen`

## Resources

The MCP server also provides these read-only resources:

### `lazydev://project-info`

Returns project structure and configuration.

### `lazydev://generated-hooks`

Returns list of all generated React Query hooks.

## Using the MCP

### Starting the Server

```bash
cd packages/lazy-dev-mcp
pnpm build
pnpm start
```

### MCP Configuration

Add to your MCP client config (e.g., Claude Desktop):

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

### Understanding the API

```javascript
// Get all endpoints
analyze_openapi({ filter: "" });

// Get counter-related endpoints
analyze_openapi({ filter: "counter" });

// Get type info for a hook
analyze_payload({ hookName: "useGetCounter" });
```

### Creating a Feature Page

1. **Analyze existing hooks:**

   ```javascript
   analyze_payload({ hookName: "useGetCounter" });
   ```

2. **Scaffold the page:**

   ```javascript
   scaffold_page({
     pagePath: "counter-dashboard",
     title: "Counter Dashboard",
     features: ["useGetCounter", "useIncrementCounter", "useResetCounter"],
     includeStore: true,
   });
   ```

### Adding a New API Endpoint (Recommended Way)

Instead of using `generate_api_hook`, follow the tsoa workflow:

1. **Add types** in `packages/api/src/types.ts`:

   ```typescript
   export interface ProductResponse {
     id: string;
     name: string;
     price: number;
   }
   ```

2. **Create controller** in `packages/api/src/controllers/product.controller.ts`:

   ```typescript
   @Route("v1/products")
   @Tags("Products")
   export class ProductController extends Controller {
     @Get()
     async getProducts(): Promise<ProductResponse[]> { ... }
   }
   ```

3. **Generate code:**

   ```bash
   pnpm codegen
   ```

4. **Scaffold UI:**

   ```javascript
   scaffold_page({
     pagePath: "products",
     title: "Products",
     features: ["useGetProducts"],
   });
   ```

## Best Practices

1. **Use analyze before scaffold** - understand what's available
2. **Prefer tsoa controllers** over `generate_api_hook` for new endpoints
3. **Review generated code** - MCP follows conventions but verify
4. **Combine tools** - analyze → scaffold page/component
5. **Check generated files** - ensure they match project patterns

## Integration with AI Agents

When an AI agent uses this MCP:

1. **For understanding code:**
   - Use `analyze_openapi` for endpoint overview
   - Use `analyze_payload` to understand types

2. **For new features:**
   - Create controllers/types manually (tsoa workflow)
   - Use `scaffold_page` or `scaffold_component` for UI

3. **For rapid prototyping:**
   - Use `scaffold_page` to quickly create pages
   - Use `scaffold_component` for reusable components
