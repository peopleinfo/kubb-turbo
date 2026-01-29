# @repo/lazy-dev-mcp

An MCP (Model Context Protocol) server for intelligent development automation in the kubb-turbo monorepo.

## Features

### API Development Tools

- **analyze_openapi** - Explore the OpenAPI specification to understand endpoints and schemas
- **analyze_payload** - Understand TypeScript types from generated hooks

### i18n Tools

- **scan_i18n** - Scan app code for translation keys and compare with locale files
- **translate_missing** - Find missing translations and add placeholders
- **add_missing_keys** - Add missing keys with placeholder values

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

### scan_i18n

Scan an app to find translation keys used in code and compare with locale files.

```json
{
  "name": "scan_i18n",
  "arguments": {
    "app": "nextjs",
    "namespace": "common",
    "includeLocations": true
  }
}
```

**Returns:**

- `usedKeys` - All translation keys found in code with file locations
- `definedKeys` - Keys defined in locale files
- `missingKeys` - Keys used in code but not defined in locales
- `unusedKeys` - Keys defined but not used in code
- `summary` - Statistics including coverage percentage

### translate_missing

Find missing translations and add placeholders to locale files.

```json
{
  "name": "translate_missing",
  "arguments": {
    "app": "nextjs",
    "sourceLocale": "en",
    "targetLocales": ["th", "ja"],
    "namespace": "common",
    "dryRun": true
  }
}
```

**Returns:** List of keys needing translation and updated files.

### add_missing_keys

Add missing translation keys to all locale files with placeholder values.

```json
{
  "name": "add_missing_keys",
  "arguments": {
    "app": "nextjs",
    "namespace": "common"
  }
}
```

**Returns:** Number of keys added and list of updated files.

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

| Resource URI     | Description               |
| ---------------- | ------------------------- |
| `project://info` | Monorepo structure overview |

## Testing

Tests are located in the `tests/` directory:

```text
tests/
├── setup.ts                    # Common test configuration
├── tools/
│   ├── analyze-openapi.test.ts
│   ├── analyze-payload.test.ts
│   └── manage-skills.test.ts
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

```text
packages/lazy-dev-mcp/
├── src/
│   ├── index.ts                 # MCP server entry point
│   ├── tools/
│   │   ├── analyze-openapi.ts   # OpenAPI analysis
│   │   ├── analyze-payload.ts   # Hook type analysis
│   │   ├── i18n-tools.ts        # i18n scanning and translation
│   │   └── manage-skills.ts     # Skills CRUD operations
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
