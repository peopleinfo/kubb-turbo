/**
 * Analyze OpenAPI specification
 */

import { readFile } from "fs/promises";
import { parse as parseYAML } from "yaml";
import { getOpenAPIPath } from "../utils/project-info.js";

interface OpenAPIEndpoint {
  path: string;
  method: string;
  operationId: string;
  summary: string;
  requestBody?: {
    required: boolean;
    schema: string;
  };
  responses: Array<{
    status: string;
    schema?: string;
  }>;
  generatedHook?: string;
}

interface OpenAPISchema {
  name: string;
  type: string;
  properties: Array<{
    name: string;
    type: string;
    required: boolean;
  }>;
}

interface AnalysisResult {
  title: string;
  version: string;
  servers: string[];
  endpoints: OpenAPIEndpoint[];
  schemas: OpenAPISchema[];
  summary: {
    totalEndpoints: number;
    totalSchemas: number;
    methods: Record<string, number>;
  };
}

export async function analyzeOpenAPI(filter: string): Promise<AnalysisResult> {
  const specPath = await getOpenAPIPath();
  const specContent = await readFile(specPath, "utf-8");
  const spec = parseYAML(specContent);

  const endpoints: OpenAPIEndpoint[] = [];
  const schemas: OpenAPISchema[] = [];
  const methodCounts: Record<string, number> = {};

  // Parse paths
  for (const [path, pathItem] of Object.entries(spec.paths || {})) {
    if (filter && !path.toLowerCase().includes(filter.toLowerCase())) {
      continue;
    }

    for (const [method, operation] of Object.entries(
      pathItem as Record<string, any>,
    )) {
      if (["get", "post", "put", "patch", "delete"].includes(method)) {
        const op = operation as any;

        // Count methods
        methodCounts[method.toUpperCase()] =
          (methodCounts[method.toUpperCase()] || 0) + 1;

        // Extract request body schema
        let requestBody: OpenAPIEndpoint["requestBody"] | undefined;
        if (op.requestBody) {
          const content = op.requestBody.content?.["application/json"];
          if (content?.schema) {
            requestBody = {
              required: op.requestBody.required || false,
              schema: extractSchemaRef(content.schema),
            };
          }
        }

        // Extract responses
        const responses: OpenAPIEndpoint["responses"] = [];
        for (const [status, response] of Object.entries(op.responses || {})) {
          const res = response as any;
          const content = res.content?.["application/json"];
          responses.push({
            status,
            schema: content?.schema
              ? extractSchemaRef(content.schema)
              : undefined,
          });
        }

        // Generate expected hook name
        const hookName =
          method === "get"
            ? `useGet${capitalize(op.operationId?.replace(/^get/, "") || "")}`
            : `use${capitalize(op.operationId || "")}`;

        endpoints.push({
          path,
          method: method.toUpperCase(),
          operationId: op.operationId || "",
          summary: op.summary || "",
          requestBody,
          responses,
          generatedHook: hookName,
        });
      }
    }
  }

  // Parse schemas
  for (const [name, schema] of Object.entries(spec.components?.schemas || {})) {
    if (filter && !name.toLowerCase().includes(filter.toLowerCase())) {
      continue;
    }

    const s = schema as any;
    const properties: OpenAPISchema["properties"] = [];
    const required = s.required || [];

    for (const [propName, propSchema] of Object.entries(s.properties || {})) {
      const ps = propSchema as any;
      properties.push({
        name: propName,
        type: ps.type || (ps.$ref ? extractSchemaRef(ps) : "unknown"),
        required: required.includes(propName),
      });
    }

    schemas.push({
      name,
      type: s.type || "object",
      properties,
    });
  }

  return {
    title: spec.info?.title || "Unknown",
    version: spec.info?.version || "0.0.0",
    servers: (spec.servers || []).map((s: any) => s.url),
    endpoints,
    schemas,
    summary: {
      totalEndpoints: endpoints.length,
      totalSchemas: schemas.length,
      methods: methodCounts,
    },
  };
}

export async function getEndpointInfo(
  operationId: string,
): Promise<OpenAPIEndpoint | null> {
  const analysis = await analyzeOpenAPI("");
  return analysis.endpoints.find((e) => e.operationId === operationId) || null;
}

function extractSchemaRef(schema: any): string {
  if (schema.$ref) {
    return schema.$ref.split("/").pop() || "unknown";
  }
  if (schema.type === "array" && schema.items) {
    return `Array<${extractSchemaRef(schema.items)}>`;
  }
  return schema.type || "unknown";
}

function capitalize(str: string): string {
  return str.charAt(0).toUpperCase() + str.slice(1);
}
