/**
 * Project information utilities
 */

import { readdir, readFile, stat } from "fs/promises";
import { join, dirname } from "path";
import { fileURLToPath } from "url";

const __dirname = dirname(fileURLToPath(import.meta.url));

// Find project root (where package.json with workspaces is)
async function findProjectRoot(): Promise<string> {
  let current = __dirname;
  while (current !== "/") {
    try {
      const pkgPath = join(current, "package.json");
      const pkg = JSON.parse(await readFile(pkgPath, "utf-8"));
      if (pkg.workspaces || pkg.name === "starter-counter-turbo") {
        return current;
      }
    } catch {
      // Continue searching
    }
    current = dirname(current);
  }
  throw new Error("Could not find project root");
}

export interface ProjectInfo {
  name: string;
  root: string;
  apps: string[];
  packages: string[];
  generatedHooks: string[];
  hasOpenAPISpec: boolean;
  hasKubbConfig: boolean;
}

export async function getProjectInfo(): Promise<ProjectInfo> {
  const root = await findProjectRoot();

  // Get apps
  const appsDir = join(root, "apps");
  const apps = await readdir(appsDir).catch(() => []);

  // Get packages
  const packagesDir = join(root, "packages");
  const packages = await readdir(packagesDir).catch(() => []);

  // Get generated hooks
  const hooksDir = join(root, "packages/api/src/gen/hooks");
  let generatedHooks: string[] = [];
  try {
    const hookFiles = await readdir(hooksDir);
    generatedHooks = hookFiles
      .filter((f) => f.startsWith("use") && f.endsWith(".ts"))
      .map((f) => f.replace(".ts", ""));
  } catch {
    // No hooks generated yet
  }

  // Check for OpenAPI spec
  const openAPIPath = join(root, "packages/api/openapi.yaml");
  let hasOpenAPISpec = false;
  try {
    await stat(openAPIPath);
    hasOpenAPISpec = true;
  } catch {
    // No spec
  }

  // Check for Kubb config
  const kubbConfigPath = join(root, "kubb.config.ts");
  let hasKubbConfig = false;
  try {
    await stat(kubbConfigPath);
    hasKubbConfig = true;
  } catch {
    // No config
  }

  return {
    name: "starter-counter-turbo",
    root,
    apps,
    packages,
    generatedHooks,
    hasOpenAPISpec,
    hasKubbConfig,
  };
}

export async function getWebAppPath(): Promise<string> {
  const root = await findProjectRoot();
  return join(root, "apps/nextjs");
}

export async function getApiPackagePath(): Promise<string> {
  const root = await findProjectRoot();
  return join(root, "packages/api");
}

export async function getOpenAPIPath(): Promise<string> {
  const root = await findProjectRoot();
  return join(root, "packages/api/openapi.yaml");
}

export async function getGeneratedPath(): Promise<string> {
  const root = await findProjectRoot();
  return join(root, "packages/api/src/gen");
}
