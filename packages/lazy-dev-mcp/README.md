# @repo/lazy-dev-mcp

An MCP (Model Context Protocol) server for intelligent development automation in the kubb-turbo monorepo.

## Features

### API Development Tools
- **analyze_openapi** - Explore the OpenAPI specification to understand endpoints and schemas
- **generate_api_hook** - Generate new API endpoints and hooks automatically
- **analyze_payload** - Understand TypeScript types from generated hooks

### Scaffolding Tools
- **scaffold_page** - Create Next.js pages with API integration
- **scaffold_component** - Create reusable React components
- **setup_i18n** - Set up i18next internationalization

### Skills Management Tools
- **list_skills** - List all installed AI coding skills
- **search_skills** - Search for skills on skills.sh
- **install_skill** - Install a skill from skills.sh
- **update_skills** - Update all installed skills
- **init_skill** - Create a new internal skill
- **get_skill** - Get the content of an installed skill

## Installation

```bash
# From monorepo root
pnpm install

# Build the MCP server
pnpm --filter @repo/lazy-dev-mcp build
```

## Usage

### Claude Desktop Configuration

Add to `~/Library/Application Support/Claude/claude_desktop_config.json`:

```json
{
  "mcpServers": {
    "lazy-dev-mcp": {
      "command": "node",
      "args": ["/absolute/path/to/packages/lazy-dev-mcp/dist/index.js"]
    }
  }
}
```

### Development

```bash
# Watch mode
pnpm --filter @repo/lazy-dev-mcp dev

# Build
pnpm --filter @repo/lazy-dev-mcp build

# Run directly
pnpm --filter @repo/lazy-dev-mcp start

# Run tests
pnpm --filter @repo/lazy-dev-mcp test

# Run tests with coverage
pnpm --filter @repo/lazy-dev-mcp test:coverage
```

## Tools Reference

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

**Returns:** List of endpoints, schemas, and generated hook names.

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

**Returns:** Generated hook name, endpoint path, and usage example.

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

**Returns:** Request/response types, query/mutation keys, and usage examples.

### scaffold_page

Create a new Next.js page with API integration.

```json
{
  "name": "scaffold_page",
  "arguments": {
    "pagePath": "dashboard",
    "title": "Dashboard",
    "features": ["useGetCounter", "useIncrementCounter"],
    "includeStore": false
  }
}
```

**Returns:** List of created files and page path.

### scaffold_component

Create a reusable React component.

```json
{
  "name": "scaffold_component",
  "arguments": {
    "name": "CounterCard",
    "type": "client",
    "location": "components",
    "hooks": ["useGetCounter"],
    "props": [
      { "name": "title", "type": "string" },
      { "name": "count", "type": "number", "optional": true }
    ]
  }
}
```

**Returns:** File path, component name, and import path.

### setup_i18n

Set up i18next internationalization for the Next.js app.

```json
{
  "name": "setup_i18n",
  "arguments": {
    "locales": ["en", "th", "ja"],
    "defaultLocale": "en",
    "namespaces": ["common", "home"]
  }
}
```

**Returns:** List of created files, instructions for completing setup.

**Creates:**
- Locale files in `locales/{locale}/{namespace}.json`
- i18n configuration in `lib/i18n/`
- Middleware for locale routing
- LanguageSwitcher component

### list_skills

List all installed AI coding skills.

```json
{
  "name": "list_skills",
  "arguments": {}
}
```

**Returns:** List of internal and external skills with their descriptions.

### search_skills

Search for available skills on skills.sh.

```json
{
  "name": "search_skills",
  "arguments": {
    "query": "react"
  }
}
```

**Returns:** List of matching skills from skills.sh.

### install_skill

Install a skill from skills.sh.

```json
{
  "name": "install_skill",
  "arguments": {
    "source": "/vercel/turborepo",
    "skillName": "turborepo"
  }
}
```

**Returns:** Installation status and skill path.

### update_skills

Update all installed skills to their latest versions.

```json
{
  "name": "update_skills",
  "arguments": {}
}
```

**Returns:** List of updated skills.

### init_skill

Create a new internal skill file.

```json
{
  "name": "init_skill",
  "arguments": {
    "name": "api-patterns",
    "description": "API development patterns for this project"
  }
}
```

**Returns:** Created skill file path.

### get_skill

Get the full content of an installed skill.

```json
{
  "name": "get_skill",
  "arguments": {
    "skillName": "kubb-turbo"
  }
}
```

**Returns:** Full markdown content of the skill.

## Resources

The MCP server provides these resources:

| Resource URI | Description |
|--------------|-------------|
| `project://info` | Monorepo structure overview |

## Testing

Tests are located in the `tests/` directory:

```
tests/
├── setup.ts                    # Common test configuration
├── tools/
│   ├── analyze-openapi.test.ts
│   ├── analyze-payload.test.ts
│   ├── generate-api-hook.test.ts
│   ├── manage-skills.test.ts
│   ├── scaffold-component.test.ts
│   └── scaffold-page.test.ts
└── utils/
    └── project-info.test.ts
```

Run tests:

```bash
pnpm test              # Run all tests
pnpm test:watch        # Watch mode
pnpm test:coverage     # With coverage report
```

## Architecture

```
packages/lazy-dev-mcp/
├── src/
│   ├── index.ts                 # MCP server entry point
│   ├── tools/
│   │   ├── analyze-openapi.ts   # OpenAPI analysis
│   │   ├── analyze-payload.ts   # Hook type analysis
│   │   ├── generate-api-hook.ts # Codegen automation
│   │   ├── manage-skills.ts     # Skills CRUD operations
│   │   ├── scaffold-component.ts
│   │   └── scaffold-page.ts
│   └── utils/
│       └── project-info.ts      # Project structure utilities
├── tests/                       # Unit tests
├── vitest.config.ts             # Test configuration
├── package.json
├── tsconfig.json
└── README.md
```

## License

MIT
