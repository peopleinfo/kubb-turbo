#!/usr/bin/env node
/**
 * lazy-dev-mcp - MCP Server for Intelligent Development Automation
 *
 * This MCP server provides tools for:
 * - Generating API hooks from endpoint specifications
 * - Analyzing TypeScript payloads from generated code
 * - Scaffolding pages and components with API integration
 * - Understanding the OpenAPI specification
 */

import { Server } from "@modelcontextprotocol/sdk/server/index.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import {
  CallToolRequestSchema,
  ListToolsRequestSchema,
  ListResourcesRequestSchema,
  ReadResourceRequestSchema,
} from "@modelcontextprotocol/sdk/types.js";

import { analyzeOpenAPI } from "./tools/analyze-openapi.js";
import { analyzePayload } from "./tools/analyze-payload.js";
import { generateApiHook } from "./tools/generate-api-hook.js";
import {
  getSkillContent,
  initSkill,
  installSkill,
  listSkills,
  searchSkills,
  updateSkills,
} from "./tools/manage-skills.js";
import { scaffoldComponent } from "./tools/scaffold-component.js";
import { scaffoldPage } from "./tools/scaffold-page.js";
import { setupI18n } from "./tools/setup-i18n.js";
import { getProjectInfo } from "./utils/project-info.js";

// Tool definitions
const TOOLS = [
  {
    name: "analyze_openapi",
    description:
      "Analyze the OpenAPI specification to understand available endpoints, schemas, and generated hooks. Use this to explore the API before making changes.",
    inputSchema: {
      type: "object" as const,
      properties: {
        filter: {
          type: "string",
          description:
            "Optional filter to narrow results (e.g., 'counter', 'user'). Leave empty for all.",
        },
      },
    },
  },
  {
    name: "generate_api_hook",
    description:
      "Generate or update an API endpoint in the OpenAPI spec and regenerate hooks. This updates openapi.yaml and runs pnpm codegen.",
    inputSchema: {
      type: "object" as const,
      properties: {
        endpoint: {
          type: "string",
          description: "API endpoint path (e.g., '/v1/users', '/v1/products/{id}')",
        },
        method: {
          type: "string",
          enum: ["GET", "POST", "PUT", "PATCH", "DELETE"],
          description: "HTTP method",
        },
        operationId: {
          type: "string",
          description: "Unique operation ID in camelCase (e.g., 'getUsers', 'createProduct')",
        },
        summary: {
          type: "string",
          description: "Brief description of the endpoint",
        },
        requestSchema: {
          type: "object",
          description: "Request body schema (for POST/PUT/PATCH)",
        },
        responseSchema: {
          type: "object",
          description: "Response schema definition",
        },
      },
      required: ["endpoint", "method", "operationId", "summary"],
    },
  },
  {
    name: "analyze_payload",
    description:
      "Analyze TypeScript types for a generated hook. Returns request/response type definitions.",
    inputSchema: {
      type: "object" as const,
      properties: {
        hookName: {
          type: "string",
          description: "Name of the hook to analyze (e.g., 'useGetCounter', 'useIncrementCounter')",
        },
      },
      required: ["hookName"],
    },
  },
  {
    name: "scaffold_page",
    description:
      "Create a new Next.js page with API integration, loading states, and error handling.",
    inputSchema: {
      type: "object" as const,
      properties: {
        pagePath: {
          type: "string",
          description: "Page path relative to app directory (e.g., 'dashboard', 'users/[id]')",
        },
        title: {
          type: "string",
          description: "Page title for the heading",
        },
        features: {
          type: "array",
          items: { type: "string" },
          description:
            "List of hooks to integrate (e.g., ['useGetCounter', 'useIncrementCounter'])",
        },
        includeStore: {
          type: "boolean",
          description: "Whether to include Zustand store integration",
        },
      },
      required: ["pagePath", "title"],
    },
  },
  {
    name: "scaffold_component",
    description: "Create a reusable React component following project conventions.",
    inputSchema: {
      type: "object" as const,
      properties: {
        name: {
          type: "string",
          description: "Component name in PascalCase (e.g., 'UserCard', 'DataTable')",
        },
        type: {
          type: "string",
          enum: ["client", "server"],
          description: "Component type - 'client' for interactive, 'server' for static",
        },
        location: {
          type: "string",
          enum: ["components", "app"],
          description: "Where to create - 'components' for reusable, 'app' for page-specific",
        },
        hooks: {
          type: "array",
          items: { type: "string" },
          description: "API hooks to integrate",
        },
        props: {
          type: "array",
          items: {
            type: "object",
            properties: {
              name: { type: "string" },
              type: { type: "string" },
              optional: { type: "boolean" },
            },
          },
          description: "Component props definition",
        },
      },
      required: ["name", "type"],
    },
  },
  // Skills Management Tools
  {
    name: "list_skills",
    description:
      "List all installed AI coding skills. Returns both internal (project-specific) and external (from skills.sh) skills.",
    inputSchema: {
      type: "object" as const,
      properties: {},
    },
  },
  {
    name: "search_skills",
    description:
      "Search for available skills on skills.sh. Use this to find skills for specific technologies or patterns.",
    inputSchema: {
      type: "object" as const,
      properties: {
        query: {
          type: "string",
          description: "Search query (e.g., 'react', 'typescript', 'shadcn')",
        },
      },
      required: ["query"],
    },
  },
  {
    name: "install_skill",
    description:
      "Install a skill from skills.sh. Use 'search_skills' first to find the right source.",
    inputSchema: {
      type: "object" as const,
      properties: {
        source: {
          type: "string",
          description: "Skill source (e.g., '/kubb-labs/kubb', '/vercel/turborepo')",
        },
        skillName: {
          type: "string",
          description: "Optional specific skill name from the source",
        },
      },
      required: ["source"],
    },
  },
  {
    name: "update_skills",
    description: "Update all installed skills to their latest versions from skills.sh.",
    inputSchema: {
      type: "object" as const,
      properties: {},
    },
  },
  {
    name: "init_skill",
    description: "Create a new internal skill file for project-specific patterns and conventions.",
    inputSchema: {
      type: "object" as const,
      properties: {
        name: {
          type: "string",
          description: "Skill name in kebab-case (e.g., 'api-patterns', 'testing-conventions')",
        },
        description: {
          type: "string",
          description: "Brief description of what this skill covers",
        },
      },
      required: ["name"],
    },
  },
  {
    name: "get_skill",
    description:
      "Get the full content of an installed skill. Use 'list_skills' first to see available skills.",
    inputSchema: {
      type: "object" as const,
      properties: {
        skillName: {
          type: "string",
          description: "Name of the skill to retrieve",
        },
      },
      required: ["skillName"],
    },
  },
  {
    name: "setup_i18n",
    description:
      "Set up i18next internationalization for the Next.js app. Creates locale files, middleware, provider, and language switcher component.",
    inputSchema: {
      type: "object" as const,
      properties: {
        locales: {
          type: "array",
          items: { type: "string" },
          description: "List of locale codes (e.g., ['en', 'th', 'ja'])",
        },
        defaultLocale: {
          type: "string",
          description: "Default locale code (e.g., 'en')",
        },
        namespaces: {
          type: "array",
          items: { type: "string" },
          description: "Translation namespaces (default: ['common', 'home'])",
        },
      },
      required: ["locales", "defaultLocale"],
    },
  },
];

// Create server
const server = new Server(
  {
    name: "lazy-dev-mcp",
    version: "0.1.0",
  },
  {
    capabilities: {
      tools: {},
      resources: {},
    },
  },
);

// Handle list tools
server.setRequestHandler(ListToolsRequestSchema, async () => {
  return { tools: TOOLS };
});

// Handle list resources
server.setRequestHandler(ListResourcesRequestSchema, async () => {
  return {
    resources: [
      {
        uri: "lazydev://project-info",
        name: "Project Information",
        description: "Overview of the kubb-turbo monorepo structure and configuration",
        mimeType: "application/json",
      },
      {
        uri: "lazydev://openapi-spec",
        name: "OpenAPI Specification",
        description: "Current OpenAPI spec from packages/api/openapi.yaml",
        mimeType: "application/yaml",
      },
      {
        uri: "lazydev://generated-hooks",
        name: "Generated Hooks",
        description: "List of all generated React Query hooks",
        mimeType: "application/json",
      },
    ],
  };
});

// Handle read resource
server.setRequestHandler(ReadResourceRequestSchema, async (request) => {
  const { uri } = request.params;

  switch (uri) {
    case "lazydev://project-info": {
      const info = await getProjectInfo();
      return {
        contents: [
          {
            uri,
            mimeType: "application/json",
            text: JSON.stringify(info, null, 2),
          },
        ],
      };
    }
    case "lazydev://openapi-spec": {
      const spec = await analyzeOpenAPI("");
      return {
        contents: [
          {
            uri,
            mimeType: "application/json",
            text: JSON.stringify(spec, null, 2),
          },
        ],
      };
    }
    case "lazydev://generated-hooks": {
      const info = await getProjectInfo();
      return {
        contents: [
          {
            uri,
            mimeType: "application/json",
            text: JSON.stringify(info.generatedHooks, null, 2),
          },
        ],
      };
    }
    default:
      throw new Error(`Unknown resource: ${uri}`);
  }
});

// Handle tool calls
server.setRequestHandler(CallToolRequestSchema, async (request) => {
  const { name, arguments: args } = request.params;

  try {
    switch (name) {
      case "analyze_openapi": {
        const result = await analyzeOpenAPI((args?.filter as string) || "");
        return {
          content: [
            {
              type: "text",
              text: JSON.stringify(result, null, 2),
            },
          ],
        };
      }

      case "generate_api_hook": {
        const result = await generateApiHook({
          endpoint: args?.endpoint as string,
          method: args?.method as string,
          operationId: args?.operationId as string,
          summary: args?.summary as string,
          requestSchema: args?.requestSchema as object | undefined,
          responseSchema: args?.responseSchema as object | undefined,
        });
        return {
          content: [
            {
              type: "text",
              text: JSON.stringify(result, null, 2),
            },
          ],
        };
      }

      case "analyze_payload": {
        const result = await analyzePayload(args?.hookName as string);
        return {
          content: [
            {
              type: "text",
              text: JSON.stringify(result, null, 2),
            },
          ],
        };
      }

      case "scaffold_page": {
        const result = await scaffoldPage({
          pagePath: args?.pagePath as string,
          title: args?.title as string,
          features: args?.features as string[] | undefined,
          includeStore: args?.includeStore as boolean | undefined,
        });
        return {
          content: [
            {
              type: "text",
              text: JSON.stringify(result, null, 2),
            },
          ],
        };
      }

      case "scaffold_component": {
        const result = await scaffoldComponent({
          name: args?.name as string,
          type: args?.type as "client" | "server",
          location: (args?.location as "components" | "app") || "components",
          hooks: args?.hooks as string[] | undefined,
          props: args?.props as
            | Array<{ name: string; type: string; optional?: boolean }>
            | undefined,
        });
        return {
          content: [
            {
              type: "text",
              text: JSON.stringify(result, null, 2),
            },
          ],
        };
      }

      // Skills Management
      case "list_skills": {
        const result = await listSkills();
        return {
          content: [
            {
              type: "text",
              text: JSON.stringify(result, null, 2),
            },
          ],
        };
      }

      case "search_skills": {
        const result = await searchSkills(args?.query as string);
        return {
          content: [
            {
              type: "text",
              text: JSON.stringify(result, null, 2),
            },
          ],
        };
      }

      case "install_skill": {
        const result = await installSkill(
          args?.source as string,
          args?.skillName as string | undefined,
        );
        return {
          content: [
            {
              type: "text",
              text: JSON.stringify(result, null, 2),
            },
          ],
        };
      }

      case "update_skills": {
        const result = await updateSkills();
        return {
          content: [
            {
              type: "text",
              text: JSON.stringify(result, null, 2),
            },
          ],
        };
      }

      case "init_skill": {
        const result = await initSkill(args?.name as string, {
          description: args?.description as string | undefined,
        });
        return {
          content: [
            {
              type: "text",
              text: JSON.stringify(result, null, 2),
            },
          ],
        };
      }

      case "get_skill": {
        const result = await getSkillContent(args?.skillName as string);
        return {
          content: [
            {
              type: "text",
              text: result.success ? result.content! : JSON.stringify(result, null, 2),
            },
          ],
        };
      }

      case "setup_i18n": {
        const result = await setupI18n({
          locales: args?.locales as string[],
          defaultLocale: args?.defaultLocale as string,
          namespaces: args?.namespaces as string[] | undefined,
        });
        return {
          content: [
            {
              type: "text",
              text: JSON.stringify(result, null, 2),
            },
          ],
        };
      }

      default:
        throw new Error(`Unknown tool: ${name}`);
    }
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    return {
      content: [
        {
          type: "text",
          text: JSON.stringify({ error: message }, null, 2),
        },
      ],
      isError: true,
    };
  }
});

// Start server
async function main() {
  const transport = new StdioServerTransport();
  await server.connect(transport);
  console.error("lazy-dev-mcp server running on stdio");
}

main().catch(console.error);
