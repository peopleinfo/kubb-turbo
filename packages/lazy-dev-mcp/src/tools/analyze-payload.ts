/**
 * Analyze payload types from generated hooks
 */

import { readFile, readdir } from "fs/promises";
import { join } from "path";
import { getGeneratedPath } from "../utils/project-info.js";

interface PayloadAnalysis {
  hookName: string;
  hookType: "query" | "mutation";
  requestType?: TypeInfo;
  responseType?: TypeInfo;
  queryKey?: string;
  mutationKey?: string;
  usage: string;
}

interface TypeInfo {
  name: string;
  definition: string;
  properties: Array<{
    name: string;
    type: string;
    required: boolean;
    description?: string;
  }>;
}

export async function analyzePayload(
  hookName: string,
): Promise<PayloadAnalysis> {
  if (!hookName.startsWith("use")) {
    hookName = `use${hookName}`;
  }

  const genPath = await getGeneratedPath();
  const hooksPath = join(genPath, "hooks");
  const typesPath = join(genPath, "types");

  // Find the hook file
  const hookFiles = await readdir(hooksPath);
  const hookFileName = hookFiles.find(
    (f) => f.toLowerCase() === `${hookName.toLowerCase()}.ts`,
  );

  if (!hookFileName) {
    throw new Error(
      `Hook ${hookName} not found. Available hooks: ${hookFiles.join(", ")}`,
    );
  }

  // Read hook file
  const hookContent = await readFile(join(hooksPath, hookFileName), "utf-8");

  // Determine if query or mutation
  const isQuery = hookContent.includes("useQuery");
  const hookType: "query" | "mutation" = isQuery ? "query" : "mutation";

  // Extract operation name from hook file
  const operationMatch = hookContent.match(/from ["']\.\.\/clients\/(\w+)/);
  const operationName = operationMatch?.[1] || hookName.replace(/^use/, "");

  // Find related types
  const typeFiles = await readdir(typesPath);

  // Look for response type
  let responseType: TypeInfo | undefined;
  const responseTypeFile = typeFiles.find((f) =>
    f.toLowerCase().includes(operationName.toLowerCase()),
  );

  if (responseTypeFile) {
    const typeContent = await readFile(
      join(typesPath, responseTypeFile),
      "utf-8",
    );
    responseType = parseTypeDefinition(
      responseTypeFile.replace(".ts", ""),
      typeContent,
    );
  }

  // Look for request type (for mutations)
  let requestType: TypeInfo | undefined;
  if (!isQuery) {
    const requestTypeFile = typeFiles.find(
      (f) =>
        f.toLowerCase().includes(operationName.toLowerCase()) &&
        f.toLowerCase().includes("request"),
    );

    if (requestTypeFile) {
      const typeContent = await readFile(
        join(typesPath, requestTypeFile),
        "utf-8",
      );
      requestType = parseTypeDefinition(
        requestTypeFile.replace(".ts", ""),
        typeContent,
      );
    }
  }

  // Extract key function
  const keyMatch = hookContent.match(/export const (\w+Key) = /);
  const keyName = keyMatch?.[1];

  // Generate usage example
  const usage = generatePayloadUsage(
    hookName,
    hookType,
    requestType !== undefined,
  );

  return {
    hookName,
    hookType,
    requestType,
    responseType,
    queryKey: isQuery ? keyName : undefined,
    mutationKey: !isQuery ? keyName : undefined,
    usage,
  };
}

function parseTypeDefinition(name: string, content: string): TypeInfo {
  const properties: TypeInfo["properties"] = [];

  // Extract type definition
  const typeMatch = content.match(/export type \w+ = \{([^}]+)\}/s);
  const definition = typeMatch?.[1]?.trim() || "";

  // Parse properties
  const propRegex = /(\w+)(\?)?\s*:\s*([^;]+)/g;
  let match;
  while ((match = propRegex.exec(definition)) !== null) {
    const [, propName, optional, propType] = match;
    properties.push({
      name: propName,
      type: propType.trim(),
      required: !optional,
    });
  }

  return {
    name,
    definition: `type ${name} = {\n  ${definition}\n}`,
    properties,
  };
}

function generatePayloadUsage(
  hookName: string,
  hookType: "query" | "mutation",
  hasRequest: boolean,
): string {
  if (hookType === "query") {
    return `
// Using ${hookName}
const { data, isLoading, error, refetch } = ${hookName}({
  query: { enabled: true },
  client: { baseURL: process.env.NEXT_PUBLIC_API_BASE_URL },
})

// Access data
if (data) {
  console.log(data)
}
`;
  } else {
    return `
// Using ${hookName}
const mutation = ${hookName}({
  client: { baseURL: process.env.NEXT_PUBLIC_API_BASE_URL },
  mutation: {
    onSuccess: (data) => {
      console.log('Success:', data)
    },
    onError: (error) => {
      console.error('Error:', error)
    },
  },
})

// Trigger mutation
${hasRequest ? "mutation.mutate({ data: { /* payload */ } })" : "mutation.mutate({})"}
`;
  }
}
