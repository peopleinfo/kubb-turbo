/**
 * Generate API hook by updating OpenAPI spec and running codegen
 */

import { readFile, writeFile } from "fs/promises";
import { exec } from "child_process";
import { promisify } from "util";
import { parse as parseYAML, stringify as stringifyYAML } from "yaml";
import { getOpenAPIPath, getProjectInfo } from "../utils/project-info.js";

const execAsync = promisify(exec);

interface GenerateHookInput {
  endpoint: string;
  method: string;
  operationId: string;
  summary: string;
  requestSchema?: object;
  responseSchema?: object;
}

interface GenerateHookResult {
  success: boolean;
  message: string;
  hookName: string;
  endpoint: string;
  method: string;
  codegenOutput?: string;
  usage: string;
}

export async function generateApiHook(
  input: GenerateHookInput,
): Promise<GenerateHookResult> {
  const {
    endpoint,
    method,
    operationId,
    summary,
    requestSchema,
    responseSchema,
  } = input;

  // Validate inputs
  if (!endpoint.startsWith("/")) {
    throw new Error("Endpoint must start with /");
  }
  if (!operationId.match(/^[a-z][a-zA-Z0-9]*$/)) {
    throw new Error("operationId must be camelCase");
  }

  const specPath = await getOpenAPIPath();
  const projectInfo = await getProjectInfo();

  // Read and parse current spec
  const specContent = await readFile(specPath, "utf-8");
  const spec = parseYAML(specContent);

  // Ensure paths and components exist
  if (!spec.paths) spec.paths = {};
  if (!spec.components) spec.components = {};
  if (!spec.components.schemas) spec.components.schemas = {};

  // Create the operation
  const operation: any = {
    operationId,
    summary,
    responses: {},
  };

  // Add request body for POST/PUT/PATCH
  if (
    ["POST", "PUT", "PATCH"].includes(method.toUpperCase()) &&
    requestSchema
  ) {
    const schemaName = `${capitalize(operationId)}Request`;
    spec.components.schemas[schemaName] = requestSchema;
    operation.requestBody = {
      required: true,
      content: {
        "application/json": {
          schema: { $ref: `#/components/schemas/${schemaName}` },
        },
      },
    };
  }

  // Add response schema
  if (responseSchema) {
    const schemaName = `${capitalize(operationId)}Response`;
    spec.components.schemas[schemaName] = responseSchema;
    operation.responses["200"] = {
      description: "OK",
      content: {
        "application/json": {
          schema: { $ref: `#/components/schemas/${schemaName}` },
        },
      },
    };
  } else {
    // Default response
    operation.responses["200"] = {
      description: "OK",
      content: {
        "application/json": {
          schema: {
            type: "object",
            properties: {
              success: { type: "boolean" },
            },
            required: ["success"],
          },
        },
      },
    };
  }

  // Add to paths
  if (!spec.paths[endpoint]) {
    spec.paths[endpoint] = {};
  }
  spec.paths[endpoint][method.toLowerCase()] = operation;

  // Write updated spec
  const updatedSpec = stringifyYAML(spec, { lineWidth: 0 });
  await writeFile(specPath, updatedSpec, "utf-8");

  // Run codegen
  let codegenOutput = "";
  try {
    const { stdout, stderr } = await execAsync("pnpm codegen", {
      cwd: projectInfo.root,
      timeout: 60000,
    });
    codegenOutput = stdout + (stderr ? `\n${stderr}` : "");
  } catch (error: any) {
    // Rollback on failure
    await writeFile(specPath, specContent, "utf-8");
    throw new Error(`Codegen failed: ${error.message}`);
  }

  // Determine hook name
  const hookName =
    method.toUpperCase() === "GET"
      ? `useGet${capitalize(operationId.replace(/^get/, ""))}`
      : `use${capitalize(operationId)}`;

  // Generate usage example
  const usage = generateUsageExample(
    hookName,
    method,
    requestSchema !== undefined,
  );

  return {
    success: true,
    message: `Successfully added ${method} ${endpoint} and generated ${hookName}`,
    hookName,
    endpoint,
    method: method.toUpperCase(),
    codegenOutput,
    usage,
  };
}

function capitalize(str: string): string {
  return str.charAt(0).toUpperCase() + str.slice(1);
}

function generateUsageExample(
  hookName: string,
  method: string,
  hasRequestBody: boolean,
): string {
  if (method.toUpperCase() === "GET") {
    return `
// Query example
import { ${hookName} } from '@repo/api'

function MyComponent() {
  const baseURL = process.env.NEXT_PUBLIC_API_BASE_URL
  
  const { data, isLoading, error } = ${hookName}({
    query: { enabled: Boolean(baseURL) },
    client: { baseURL },
  })
  
  if (isLoading) return <div>Loading...</div>
  if (error) return <div>Error: {error.message}</div>
  
  return <div>{JSON.stringify(data)}</div>
}
`;
  } else {
    const mutateCall = hasRequestBody
      ? "mutation.mutate({ data: { /* your payload */ } })"
      : "mutation.mutate({})";

    return `
// Mutation example
import { useQueryClient } from '@tanstack/react-query'
import { ${hookName} } from '@repo/api'

function MyComponent() {
  const queryClient = useQueryClient()
  const baseURL = process.env.NEXT_PUBLIC_API_BASE_URL
  
  const mutation = ${hookName}({
    client: { baseURL },
    mutation: {
      onSuccess: (data) => {
        // Handle success
        console.log('Success:', data)
        // Invalidate related queries if needed
        // queryClient.invalidateQueries({ queryKey: getXxxQueryKey() })
      },
    },
  })
  
  const handleAction = () => {
    ${mutateCall}
  }
  
  return (
    <button onClick={handleAction} disabled={mutation.isPending}>
      {mutation.isPending ? 'Loading...' : 'Submit'}
    </button>
  )
}
`;
  }
}
