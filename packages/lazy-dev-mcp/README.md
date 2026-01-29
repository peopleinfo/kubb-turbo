# @repo/lazy-dev-mcp

An MCP (Model Context Protocol) server for intelligent development automation in the kubb-turbo monorepo.

## Features

- **analyze_openapi** - Explore the OpenAPI specification to understand endpoints and schemas
- **generate_api_hook** - Generate new API endpoints and hooks automatically
- **analyze_payload** - Understand TypeScript types from generated hooks
- **scaffold_page** - Create Next.js pages with API integration
- **scaffold_component** - Create reusable React components

## Installation

```bash
# From monorepo root
pnpm install

# Build the MCP server
cd packages/lazy-dev-mcp
pnpm build
```

## Usage

### As MCP Server

Add to your MCP client configuration:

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

### Development

```bash
# Watch mode
pnpm dev

# Build
pnpm build

# Run directly
pnpm start
```

## Tools

### analyze_openapi

Analyze the OpenAPI specification to understand available endpoints.

```json
{
  "name": "analyze_openapi",
  "arguments": {
    "filter": "counter"
  }
}
```

### generate_api_hook

Generate a new API endpoint and its hooks.

```json
{
  "name": "generate_api_hook",
  "arguments": {
    "endpoint": "/v1/users",
    "method": "GET",
    "operationId": "getUsers",
    "summary": "List all users",
    "responseSchema": {
      "type": "array",
      "items": {
        "type": "object",
        "properties": {
          "id": { "type": "string" },
          "name": { "type": "string" }
        }
      }
    }
  }
}
```

### analyze_payload

Analyze TypeScript types for a generated hook.

```json
{
  "name": "analyze_payload",
  "arguments": {
    "hookName": "useGetCounter"
  }
}
```

### scaffold_page

Create a new page with API integration.

```json
{
  "name": "scaffold_page",
  "arguments": {
    "pagePath": "dashboard",
    "title": "Dashboard",
    "features": ["useGetCounter", "useIncrementCounter"]
  }
}
```

### scaffold_component

Create a reusable component.

```json
{
  "name": "scaffold_component",
  "arguments": {
    "name": "CounterCard",
    "type": "client",
    "hooks": ["useGetCounter"]
  }
}
```

## Resources

The MCP server also provides these resources:

- `lazydev://project-info` - Monorepo structure overview
- `lazydev://openapi-spec` - Current OpenAPI specification
- `lazydev://generated-hooks` - List of available hooks

## Architecture

```text
packages/lazy-dev-mcp/
├── src/
│   ├── index.ts           # MCP server entry point
│   ├── tools/
│   │   ├── analyze-openapi.ts
│   │   ├── analyze-payload.ts
│   │   ├── generate-api-hook.ts
│   │   ├── scaffold-component.ts
│   │   └── scaffold-page.ts
│   └── utils/
│       └── project-info.ts
├── package.json
├── tsconfig.json
└── README.md
```
