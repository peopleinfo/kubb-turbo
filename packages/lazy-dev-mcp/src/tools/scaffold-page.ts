/**
 * Scaffold a new Next.js page with API integration
 */

import { mkdir, writeFile } from "fs/promises";
import { join } from "path";
import { getWebAppPath } from "../utils/project-info.js";

interface ScaffoldPageInput {
  pagePath: string;
  title: string;
  features?: string[];
  includeStore?: boolean;
}

interface ScaffoldPageResult {
  success: boolean;
  message: string;
  createdFiles: string[];
  pagePath: string;
}

export async function scaffoldPage(
  input: ScaffoldPageInput,
): Promise<ScaffoldPageResult> {
  const { pagePath, title, features = [], includeStore = false } = input;

  const webAppPath = await getWebAppPath();
  const appPath = join(webAppPath, "app", pagePath);
  const createdFiles: string[] = [];

  // Create directory
  await mkdir(appPath, { recursive: true });

  // Generate component name from path
  const componentName =
    pagePath
      .split("/")
      .filter((p) => !p.startsWith("["))
      .pop()
      ?.split("-")
      .map((s) => s.charAt(0).toUpperCase() + s.slice(1))
      .join("") || "Page";

  // Create page.tsx
  const pageContent = generatePageContent(title, componentName);
  const pageTsxPath = join(appPath, "page.tsx");
  await writeFile(pageTsxPath, pageContent, "utf-8");
  createdFiles.push(pageTsxPath);

  // Create component file if there are features
  if (features.length > 0 || includeStore) {
    const componentContent = generateComponentContent(
      componentName,
      title,
      features,
      includeStore,
    );
    const componentPath = join(
      appPath,
      `${kebabCase(componentName)}-content.tsx`,
    );
    await writeFile(componentPath, componentContent, "utf-8");
    createdFiles.push(componentPath);
  }

  return {
    success: true,
    message: `Created page at /app/${pagePath}`,
    createdFiles,
    pagePath: `/app/${pagePath}`,
  };
}

function generatePageContent(title: string, componentName: string): string {
  return `import { ${componentName}Content } from './${kebabCase(componentName)}-content'

export default function ${componentName}Page() {
  return (
    <main className="min-h-screen bg-white p-6 text-zinc-900">
      <div className="mx-auto max-w-5xl">
        <h1 className="text-3xl font-bold mb-6">${title}</h1>
        <${componentName}Content />
      </div>
    </main>
  )
}
`;
}

function generateComponentContent(
  componentName: string,
  title: string,
  features: string[],
  includeStore: boolean,
): string {
  const imports: string[] = [
    "'use client'",
    "",
    "import { useMemo } from 'react'",
  ];
  const hookImports: string[] = [];
  const queryKeyImports: string[] = [];
  const storeImports: string[] = [];

  // Process features
  for (const feature of features) {
    hookImports.push(feature);

    // Extract operation name and add query key
    const opName = feature.replace(/^use/, "");
    if (feature.startsWith("useGet")) {
      queryKeyImports.push(`get${opName.replace(/^Get/, "")}QueryKey`);
    }
  }

  // Add API imports
  if (hookImports.length > 0 || queryKeyImports.length > 0) {
    imports.push("import { useQueryClient } from '@tanstack/react-query'");
    const allApiImports = [...hookImports, ...queryKeyImports];
    imports.push(`import { ${allApiImports.join(", ")} } from '@repo/api'`);
  }

  // Add store imports
  if (includeStore) {
    imports.push("import { useCounterStore } from '@/store/counter'");
    storeImports.push("useCounterStore");
  }

  // Add button import
  imports.push("import { Button } from '@/components/ui/button'");

  // Generate component body
  const body = generateComponentBody(features, includeStore, queryKeyImports);

  return `${imports.join("\n")}

export function ${componentName}Content() {
  const queryClient = useQueryClient()
  const baseURL = useMemo(() => process.env.NEXT_PUBLIC_API_BASE_URL, [])
  const apiEnabled = Boolean(baseURL)

  ${includeStore ? "// Local store\n  const count = useCounterStore((s) => s.count)\n  const localInc = useCounterStore((s) => s.inc)\n" : ""}
${body}

  return (
    <div className="space-y-6">
      ${generateJSX(features)}
    </div>
  )
}
`;
}

function generateComponentBody(
  features: string[],
  includeStore: boolean,
  queryKeyImports: string[],
): string {
  const lines: string[] = [];

  for (const feature of features) {
    const varName =
      feature.charAt(0).toLowerCase() + feature.slice(1).replace(/^use/, "");

    if (feature.startsWith("useGet")) {
      // Query hook
      lines.push(`
  const ${varName}Query = ${feature}({
    query: { enabled: apiEnabled },
    client: { baseURL },
  })`);
    } else {
      // Mutation hook
      const queryKeyName = queryKeyImports[0] || null;
      lines.push(`
  const ${varName}Mutation = ${feature}({
    client: { baseURL },
    mutation: {
      onSuccess: () => {
        ${queryKeyName ? `queryClient.invalidateQueries({ queryKey: ${queryKeyName}() })` : "// Invalidate queries as needed"}
      },
    },
  })`);
    }
  }

  // Loading state
  if (features.length > 0) {
    const queryVars = features
      .filter((f) => f.startsWith("useGet"))
      .map(
        (f) =>
          `${f.charAt(0).toLowerCase() + f.slice(1).replace(/^use/, "")}Query.isLoading`,
      );
    const mutationVars = features
      .filter((f) => !f.startsWith("useGet"))
      .map(
        (f) =>
          `${f.charAt(0).toLowerCase() + f.slice(1).replace(/^use/, "")}Mutation.isPending`,
      );

    const allVars = [...queryVars, ...mutationVars];
    if (allVars.length > 0) {
      lines.push(`\n  const isLoading = ${allVars.join(" || ")}`);
    }
  }

  return lines.join("\n");
}

function generateJSX(features: string[]): string {
  const parts: string[] = [];

  // Status card
  parts.push(`
      {/* API Status */}
      <div className="rounded-xl border border-zinc-200 p-4">
        <h2 className="font-semibold mb-2">API Status</h2>
        {apiEnabled ? (
          <p className="text-green-600 text-sm">✓ Connected to API</p>
        ) : (
          <p className="text-zinc-500 text-sm">Set NEXT_PUBLIC_API_BASE_URL to connect</p>
        )}
      </div>`);

  // Data display for query hooks
  for (const feature of features) {
    if (feature.startsWith("useGet")) {
      const varName = `${feature.charAt(0).toLowerCase() + feature.slice(1).replace(/^use/, "")}Query`;
      parts.push(`
      {/* Data from ${feature} */}
      <div className="rounded-xl border border-zinc-200 p-4">
        <h2 className="font-semibold mb-2">${feature.replace(/^useGet/, "")} Data</h2>
        {${varName}.isLoading ? (
          <p className="text-zinc-500">Loading...</p>
        ) : ${varName}.error ? (
          <p className="text-red-600">Error: {${varName}.error.message}</p>
        ) : (
          <pre className="text-sm bg-zinc-50 p-2 rounded overflow-auto">
            {JSON.stringify(${varName}.data, null, 2)}
          </pre>
        )}
      </div>`);
    }
  }

  // Action buttons for mutation hooks
  const mutations = features.filter((f) => !f.startsWith("useGet"));
  if (mutations.length > 0) {
    const buttons = mutations.map((feature) => {
      const varName = `${feature.charAt(0).toLowerCase() + feature.slice(1).replace(/^use/, "")}Mutation`;
      const label = feature
        .replace(/^use/, "")
        .replace(/([A-Z])/g, " $1")
        .trim();
      return `
          <Button
            onClick={() => ${varName}.mutate({})}
            disabled={${varName}.isPending}
          >
            {${varName}.isPending ? 'Loading...' : '${label}'}
          </Button>`;
    });

    parts.push(`
      {/* Actions */}
      <div className="rounded-xl border border-zinc-200 p-4">
        <h2 className="font-semibold mb-2">Actions</h2>
        <div className="flex gap-2">${buttons.join("")}
        </div>
      </div>`);
  }

  return parts.join("\n");
}

function kebabCase(str: string): string {
  return str
    .replace(/([a-z])([A-Z])/g, "$1-$2")
    .replace(/[\s_]+/g, "-")
    .toLowerCase();
}
