/**
 * Scaffold a new React component
 */

import { mkdir, writeFile } from "fs/promises";
import { join } from "path";
import { getWebAppPath } from "../utils/project-info.js";

interface ComponentProp {
  name: string;
  type: string;
  optional?: boolean;
}

interface ScaffoldComponentInput {
  name: string;
  type: "client" | "server";
  location?: "components" | "app";
  hooks?: string[];
  props?: ComponentProp[];
}

interface ScaffoldComponentResult {
  success: boolean;
  message: string;
  filePath: string;
  componentName: string;
  importPath: string;
}

export async function scaffoldComponent(
  input: ScaffoldComponentInput,
): Promise<ScaffoldComponentResult> {
  const { name, type, location = "components", hooks = [], props = [] } = input;

  const webAppPath = await getWebAppPath();
  const fileName = kebabCase(name);

  let targetDir: string;
  let importPath: string;

  if (location === "components") {
    targetDir = join(webAppPath, "components");
    importPath = `@/components/${fileName}`;
  } else {
    targetDir = join(webAppPath, "app");
    importPath = `./${fileName}`;
  }

  await mkdir(targetDir, { recursive: true });

  const filePath = join(targetDir, `${fileName}.tsx`);
  const content = generateComponentContent(name, type, hooks, props);

  await writeFile(filePath, content, "utf-8");

  return {
    success: true,
    message: `Created component ${name} at ${filePath}`,
    filePath,
    componentName: name,
    importPath,
  };
}

function generateComponentContent(
  name: string,
  type: "client" | "server",
  hooks: string[],
  props: ComponentProp[],
): string {
  const lines: string[] = [];

  // Client directive
  if (type === "client") {
    lines.push("'use client'");
    lines.push("");
  }

  // Imports
  const reactImports: string[] = [];
  if (type === "client" && hooks.length > 0) {
    reactImports.push("useMemo");
  }
  if (reactImports.length > 0) {
    lines.push(`import { ${reactImports.join(", ")} } from 'react'`);
  }

  if (hooks.length > 0) {
    lines.push("import { useQueryClient } from '@tanstack/react-query'");
    lines.push(`import { ${hooks.join(", ")} } from '@repo/api'`);
  }

  lines.push("import { cn } from '@/lib/utils'");

  lines.push("");

  // Props interface
  if (props.length > 0) {
    lines.push(`export interface ${name}Props {`);
    for (const prop of props) {
      const optional = prop.optional ? "?" : "";
      lines.push(`  ${prop.name}${optional}: ${prop.type}`);
    }
    lines.push("  className?: string");
    lines.push("}");
    lines.push("");
  } else {
    lines.push(`export interface ${name}Props {`);
    lines.push("  className?: string");
    lines.push("}");
    lines.push("");
  }

  // Component function
  const propsDestructure =
    props.length > 0
      ? `{ ${props.map((p) => p.name).join(", ")}, className }`
      : "{ className }";

  lines.push(`export function ${name}(${propsDestructure}: ${name}Props) {`);

  // Hook setup
  if (hooks.length > 0 && type === "client") {
    lines.push("  const queryClient = useQueryClient()");
    lines.push(
      "  const baseURL = useMemo(() => process.env.NEXT_PUBLIC_API_BASE_URL, [])",
    );
    lines.push("  const apiEnabled = Boolean(baseURL)");
    lines.push("");

    // Add hook calls
    for (const hook of hooks) {
      const varName =
        hook.replace(/^use/, "").charAt(0).toLowerCase() +
        hook.replace(/^use/, "").slice(1);

      if (hook.startsWith("useGet")) {
        lines.push(`  const ${varName} = ${hook}({`);
        lines.push("    query: { enabled: apiEnabled },");
        lines.push("    client: { baseURL },");
        lines.push("  })");
      } else {
        lines.push(`  const ${varName} = ${hook}({`);
        lines.push("    client: { baseURL },");
        lines.push("    mutation: {");
        lines.push("      onSuccess: () => {");
        lines.push("        // Handle success");
        lines.push("      },");
        lines.push("    },");
        lines.push("  })");
      }
      lines.push("");
    }
  }

  // Return JSX
  lines.push("  return (");
  lines.push(
    `    <div className={cn("rounded-xl border border-zinc-200 p-4", className)}>`,
  );
  lines.push(`      <h3 className="font-semibold mb-2">${name}</h3>`);

  if (hooks.length > 0) {
    // Add data display for queries
    for (const hook of hooks) {
      if (hook.startsWith("useGet")) {
        const varName =
          hook.replace(/^use/, "").charAt(0).toLowerCase() +
          hook.replace(/^use/, "").slice(1);
        lines.push(`      {${varName}.isLoading ? (`);
        lines.push(
          '        <p className="text-zinc-500 text-sm">Loading...</p>',
        );
        lines.push(`      ) : ${varName}.error ? (`);
        lines.push(
          `        <p className="text-red-600 text-sm">Error: {${varName}.error.message}</p>`,
        );
        lines.push("      ) : (");
        lines.push(
          `        <pre className="text-xs bg-zinc-50 p-2 rounded overflow-auto">`,
        );
        lines.push(`          {JSON.stringify(${varName}.data, null, 2)}`);
        lines.push("        </pre>");
        lines.push("      )}");
      }
    }
  } else {
    lines.push(
      '      <p className="text-zinc-600 text-sm">Component content goes here</p>',
    );
  }

  lines.push("    </div>");
  lines.push("  )");
  lines.push("}");
  lines.push("");

  return lines.join("\n");
}

function kebabCase(str: string): string {
  return str
    .replace(/([a-z])([A-Z])/g, "$1-$2")
    .replace(/[\s_]+/g, "-")
    .toLowerCase();
}
