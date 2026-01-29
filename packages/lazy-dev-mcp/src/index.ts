#!/usr/bin/env node
/**
 * lazy-dev-mcp - MCP Server for Intelligent Development Automation
 *
 * This MCP server provides tools for:
 * - Analyzing OpenAPI specifications and TypeScript payloads
 * - Scanning and managing i18n translations
 * - Managing AI coding skills
 */

import { Server } from "@modelcontextprotocol/sdk/server/index.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import {
  CallToolRequestSchema,
  ListResourcesRequestSchema,
  ListToolsRequestSchema,
  ReadResourceRequestSchema,
} from "@modelcontextprotocol/sdk/types.js";

import { analyzeOpenAPI } from "./tools/analyze-openapi.js";
import { analyzePayload } from "./tools/analyze-payload.js";
import { addMissingKeys, scanI18n, translateMissing } from "./tools/i18n-tools.js";
import {
  getSkillContent,
  initSkill,
  installSkill,
  listSkills,
  searchSkills,
  updateSkills,
} from "./tools/manage-skills.js";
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
    name: "scan_i18n",
    description:
      "Scan an app to find all translation keys used in code and compare with locale files. Returns missing keys (used but not defined) and unused keys (defined but not used).",
    inputSchema: {
      type: "object" as const,
      properties: {
        app: {
          type: "string",
          description: "Specific app to scan (e.g., 'nextjs', 'docs'). Defaults to 'nextjs'.",
        },
        namespace: {
          type: "string",
          description: "Optional namespace to filter results (e.g., 'common', 'home').",
        },
        includeLocations: {
          type: "boolean",
          description: "Include file locations for each used key (default: true).",
        },
      },
    },
  },
  {
    name: "translate_missing",
    description:
      "Automatically translate missing keys from source locale to target locales. Uses built-in translations for common words.",
    inputSchema: {
      type: "object" as const,
      properties: {
        app: {
          type: "string",
          description: "App to translate for (default: 'nextjs').",
        },
        sourceLocale: {
          type: "string",
          description: "Source locale to translate from (default: 'en').",
        },
        targetLocales: {
          type: "array",
          items: { type: "string" },
          description: "Target locales. If not provided, translates to all configured locales.",
        },
        namespace: {
          type: "string",
          description: "Only translate specific namespace.",
        },
        keys: {
          type: "array",
          items: { type: "string" },
          description: "Only translate specific keys.",
        },
        dryRun: {
          type: "boolean",
          description: "Preview translations without making changes (default: false).",
        },
      },
    },
  },
  {
    name: "add_missing_keys",
    description:
      "Add missing translation keys to all locale files with placeholder values. Use after scan_i18n to fix missing translations.",
    inputSchema: {
      type: "object" as const,
      properties: {
        app: {
          type: "string",
          description: "App to add keys for (default: 'nextjs').",
        },
        namespace: {
          type: "string",
          description: "Only add keys for specific namespace.",
        },
      },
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
              text: result.success ? (result.content ?? "") : JSON.stringify(result, null, 2),
            },
          ],
        };
      }

      case "scan_i18n": {
        const result = await scanI18n({
          app: args?.app as string | undefined,
          namespace: args?.namespace as string | undefined,
          includeLocations: args?.includeLocations as boolean | undefined,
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

      case "translate_missing": {
        const result = await translateMissing({
          app: args?.app as string | undefined,
          sourceLocale: args?.sourceLocale as string | undefined,
          targetLocales: args?.targetLocales as string[] | undefined,
          namespace: args?.namespace as string | undefined,
          keys: args?.keys as string[] | undefined,
          dryRun: args?.dryRun as boolean | undefined,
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

      case "add_missing_keys": {
        const result = await addMissingKeys({
          app: args?.app as string | undefined,
          namespace: args?.namespace as string | undefined,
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
