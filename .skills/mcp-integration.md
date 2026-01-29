---
name: MCP Integration
description: Using lazy-dev-mcp for intelligent development automation
---

# MCP Integration Skill

## Overview

The `lazy-dev-mcp` package provides an MCP (Model Context Protocol) server that offers intelligent development automation tools for this monorepo.

## Key Files

- **MCP Package**: `packages/lazy-dev-mcp/`
- **OpenAPI Spec**: `packages/api/openapi.yaml`
- **Generated Code**: `packages/api/src/gen/`
- **Skills**: `.skills/`

## Available Tools

### API Development Tools

#### 1. `analyze_openapi`

Analyze the OpenAPI specification to understand available endpoints and schemas.

```json
{
  "filter": "counter"
}
```

**Returns:** Endpoints, schemas, generated hook names, and summary.

**Use cases:**
- Explore what endpoints exist before adding new ones
- Find hook names to use in frontend code
- Understand the API structure

#### 2. `analyze_payload`

Analyze TypeScript types for a generated hook.

```json
{
  "hookName": "useGetCounter"
}
```

**Returns:** Request/response types, query/mutation keys, and usage examples.

**Use cases:**
- Understand what data a hook returns
- Find request body shape for mutations
- Get copy-paste usage examples

#### 3. `generate_api_hook`

Generate a new API endpoint in the OpenAPI spec and run codegen.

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

**Returns:** Generated hook name, endpoint path, and usage example.

### Scaffolding Tools

#### 4. `scaffold_page`

Create a new Next.js page with API integration.

```json
{
  "pagePath": "dashboard",
  "title": "Dashboard",
  "features": ["useGetCounter", "useIncrementCounter"],
  "includeStore": true
}
```

**What it does:**
1. Creates `apps/nextjs/app/{pagePath}/page.tsx`
2. Creates component file with hook integration
3. Adds proper loading/error states
4. Sets up cache invalidation
5. Optionally includes Zustand store

#### 5. `scaffold_component`

Create a reusable React component.

```json
{
  "name": "UserCard",
  "type": "client",
  "location": "components",
  "hooks": ["useGetUser"],
  "props": [
    { "name": "userId", "type": "string" },
    { "name": "className", "type": "string", "optional": true }
  ]
}
```

**Returns:** File path, component name, and import path.

#### 6. `setup_i18n`

Set up i18next internationalization for the Next.js app.

```json
{
  "locales": ["en", "th", "ja"],
  "defaultLocale": "en",
  "namespaces": ["common", "home"]
}
```

**What it does:**
1. Creates locale files in `locales/{locale}/{namespace}.json`
2. Creates i18n configuration in `lib/i18n/`
3. Creates middleware for locale routing
4. Creates LanguageSwitcher component

**Returns:** List of created files and setup instructions.

### Skills Management Tools

#### 7. `list_skills`

List all installed AI coding skills.

```json
{}
```

**Returns:** List of internal and external skills with descriptions.

#### 8. `search_skills`

Search for available skills on skills.sh.

```json
{
  "query": "react"
}
```

**Returns:** Matching skills from skills.sh.

#### 9. `install_skill`

Install a skill from skills.sh.

```json
{
  "source": "/vercel/turborepo",
  "skillName": "turborepo"
}
```

**Returns:** Installation status and skill path.

#### 10. `update_skills`

Update all installed skills to their latest versions.

```json
{}
```

**Returns:** List of updated skills.

#### 11. `init_skill`

Create a new internal skill file.

```json
{
  "name": "api-patterns",
  "description": "API development patterns for this project"
}
```

**Returns:** Created skill file path.

#### 12. `get_skill`

Get the full content of an installed skill.

```json
{
  "skillName": "kubb-turbo"
}
```

**Returns:** Full markdown content of the skill.

## Resources

The MCP server provides these resources:

| Resource | Description |
|----------|-------------|
| `project://info` | Project structure and available hooks |

## Setup

### Build the Server

```bash
pnpm --filter @repo/lazy-dev-mcp build
```

### Claude Desktop Configuration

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
     features: ["useGetCounter", "useIncrementCounter"],
     includeStore: true,
   });
   ```

### Adding a New API Endpoint

1. **Generate the hook:**

   ```javascript
   generate_api_hook({
     endpoint: "/v1/products",
     method: "GET",
     operationId: "getProducts",
     summary: "List all products",
     responseSchema: {
       type: "array",
       items: {
         type: "object",
         properties: {
           id: { type: "string" },
           name: { type: "string" },
           price: { type: "number" }
         }
       }
     }
   });
   ```

2. **Scaffold the UI:**

   ```javascript
   scaffold_page({
     pagePath: "products",
     title: "Products",
     features: ["useGetProducts"],
   });
   ```

### Managing Skills

```javascript
// List installed skills
list_skills({});

// Search for skills
search_skills({ query: "nextjs" });

// Install a skill
install_skill({ source: "/vercel/turborepo" });

// Create a new internal skill
init_skill({
  name: "my-patterns",
  description: "Custom patterns for this project"
});

// Get skill content
get_skill({ skillName: "kubb-turbo" });
```

## Testing

Run tests for the MCP server:

```bash
pnpm --filter @repo/lazy-dev-mcp test           # Run all tests
pnpm --filter @repo/lazy-dev-mcp test:watch     # Watch mode
pnpm --filter @repo/lazy-dev-mcp test:coverage  # With coverage
```

## Best Practices

1. **Use analyze before scaffold** - understand what's available
2. **Review generated code** - MCP follows conventions but verify
3. **Combine tools** - analyze → scaffold page/component
4. **Use skills** - `get_skill` to learn project patterns

## Integration with AI Agents

When an AI agent uses this MCP:

1. **For understanding code:**
   - Use `analyze_openapi` for endpoint overview
   - Use `analyze_payload` to understand types
   - Use `get_skill` to learn project conventions

2. **For new features:**
   - Use `generate_api_hook` to add endpoints
   - Use `scaffold_page` or `scaffold_component` for UI

3. **For project patterns:**
   - Use `list_skills` to see available skills
   - Use `get_skill` to read specific skill content

4. **For extending capabilities:**
   - Use `search_skills` to find community skills
   - Use `install_skill` to add new skills
   - Use `init_skill` to document new patterns
