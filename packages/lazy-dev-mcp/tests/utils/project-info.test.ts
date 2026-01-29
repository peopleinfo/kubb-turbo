/**
 * Tests for project-info.ts
 */

import * as fs from "fs/promises";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  getApiPackagePath,
  getGeneratedPath,
  getOpenAPIPath,
  getProjectInfo,
  getWebAppPath,
} from "../../src/utils/project-info.js";

// Mock dependencies
vi.mock("fs/promises");

const mockPackageJson = JSON.stringify({
  name: "starter-counter-turbo",
  workspaces: ["apps/*", "packages/*"],
});

describe("getProjectInfo", () => {
  beforeEach(() => {
    vi.mocked(fs.readFile).mockImplementation(async (path: any) => {
      if (path.includes("package.json")) {
        return mockPackageJson;
      }
      return "";
    });

    vi.mocked(fs.readdir).mockImplementation(async (path: any) => {
      if (path.includes("apps")) {
        return ["web", "docs"] as any;
      }
      if (path.includes("packages")) {
        return ["api", "ui", "lazy-dev-mcp"] as any;
      }
      if (path.includes("hooks")) {
        return ["useGetCounter.ts", "useIncrementCounter.ts"] as any;
      }
      return [] as any;
    });

    vi.mocked(fs.stat).mockResolvedValue({} as any);
  });

  afterEach(() => {
    vi.clearAllMocks();
  });

  it("should return project info structure", async () => {
    const info = await getProjectInfo();

    expect(info).toHaveProperty("name");
    expect(info).toHaveProperty("root");
    expect(info).toHaveProperty("apps");
    expect(info).toHaveProperty("packages");
    expect(info).toHaveProperty("generatedHooks");
    expect(info).toHaveProperty("hasOpenAPISpec");
    expect(info).toHaveProperty("hasKubbConfig");
  });

  it("should return correct project name", async () => {
    const info = await getProjectInfo();

    expect(info.name).toBe("starter-counter-turbo");
  });

  it("should list apps", async () => {
    const info = await getProjectInfo();

    expect(info.apps).toContain("web");
    expect(info.apps).toContain("docs");
  });

  it("should list packages", async () => {
    const info = await getProjectInfo();

    expect(info.packages).toContain("api");
    expect(info.packages).toContain("ui");
    expect(info.packages).toContain("lazy-dev-mcp");
  });

  it("should list generated hooks", async () => {
    // Override mock for this specific test
    vi.mocked(fs.readdir).mockImplementation(async (path: any) => {
      const pathStr = path.toString();
      if (pathStr.includes("apps")) {
        return ["web", "docs"] as any;
      }
      if (pathStr.includes("packages") && !pathStr.includes("hooks")) {
        return ["api", "ui", "lazy-dev-mcp"] as any;
      }
      if (pathStr.includes("hooks")) {
        return ["useGetCounter.ts", "useIncrementCounter.ts"] as any;
      }
      return [] as any;
    });

    const info = await getProjectInfo();

    expect(info.generatedHooks).toContain("useGetCounter");
    expect(info.generatedHooks).toContain("useIncrementCounter");
  });

  it("should filter non-hook files", async () => {
    vi.mocked(fs.readdir).mockImplementation(async (path: any) => {
      if (path.includes("hooks")) {
        return ["useGetCounter.ts", "index.ts", "helpers.ts"] as any;
      }
      return [] as any;
    });

    const info = await getProjectInfo();

    expect(info.generatedHooks).toContain("useGetCounter");
    expect(info.generatedHooks).not.toContain("index");
    expect(info.generatedHooks).not.toContain("helpers");
  });

  it("should detect OpenAPI spec", async () => {
    const info = await getProjectInfo();

    expect(info.hasOpenAPISpec).toBe(true);
  });

  it("should detect Kubb config", async () => {
    const info = await getProjectInfo();

    expect(info.hasKubbConfig).toBe(true);
  });

  it("should handle missing hooks directory", async () => {
    vi.mocked(fs.readdir).mockImplementation(async (path: any) => {
      if (path.includes("hooks")) {
        throw new Error("ENOENT");
      }
      return [] as any;
    });

    const info = await getProjectInfo();

    expect(info.generatedHooks).toEqual([]);
  });

  it("should handle missing OpenAPI spec", async () => {
    vi.mocked(fs.stat).mockImplementation(async (path: any) => {
      if (path.includes("openapi.yaml")) {
        throw new Error("ENOENT");
      }
      return {} as any;
    });

    const info = await getProjectInfo();

    expect(info.hasOpenAPISpec).toBe(false);
  });
});

describe("getWebAppPath", () => {
  beforeEach(() => {
    vi.mocked(fs.readFile).mockResolvedValue(mockPackageJson);
  });

  it("should return web app path", async () => {
    const path = await getWebAppPath();

    expect(path).toContain("apps/nextjs");
  });
});

describe("getApiPackagePath", () => {
  beforeEach(() => {
    vi.mocked(fs.readFile).mockResolvedValue(mockPackageJson);
  });

  it("should return API package path", async () => {
    const path = await getApiPackagePath();

    expect(path).toContain("packages/api");
  });
});

describe("getOpenAPIPath", () => {
  beforeEach(() => {
    vi.mocked(fs.readFile).mockResolvedValue(mockPackageJson);
  });

  it("should return OpenAPI spec path", async () => {
    const path = await getOpenAPIPath();

    expect(path).toContain("packages/api/openapi.yaml");
  });
});

describe("getGeneratedPath", () => {
  beforeEach(() => {
    vi.mocked(fs.readFile).mockResolvedValue(mockPackageJson);
  });

  it("should return generated code path", async () => {
    const path = await getGeneratedPath();

    expect(path).toContain("packages/api/src/gen");
  });
});
