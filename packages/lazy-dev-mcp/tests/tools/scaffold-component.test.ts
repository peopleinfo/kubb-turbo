/**
 * Tests for scaffold-component.ts
 */

import * as fs from "fs/promises";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { scaffoldComponent } from "../../src/tools/scaffold-component.js";

// Mock dependencies
vi.mock("fs/promises");
vi.mock("../../src/utils/project-info.js", () => ({
  getWebAppPath: vi.fn().mockResolvedValue("/mock/apps/nextjs"),
}));

describe("scaffoldComponent", () => {
  beforeEach(() => {
    vi.mocked(fs.mkdir).mockResolvedValue(undefined);
    vi.mocked(fs.writeFile).mockResolvedValue(undefined);
  });

  afterEach(() => {
    vi.clearAllMocks();
  });

  it("should create component file in components directory", async () => {
    const result = await scaffoldComponent({
      name: "UserCard",
      type: "client",
      location: "components",
    });

    expect(result.success).toBe(true);
    expect(result.filePath).toBe("/mock/apps/nextjs/components/user-card.tsx");
    expect(result.importPath).toBe("@/components/user-card");
  });

  it("should create component file in app directory", async () => {
    const result = await scaffoldComponent({
      name: "DataTable",
      type: "server",
      location: "app",
    });

    expect(result.filePath).toBe("/mock/apps/nextjs/app/data-table.tsx");
    expect(result.importPath).toBe("./data-table");
  });

  it("should add 'use client' directive for client components", async () => {
    await scaffoldComponent({
      name: "ClientComponent",
      type: "client",
    });

    const writeCall = vi.mocked(fs.writeFile).mock.calls[0];
    const content = writeCall?.[1] as string;

    expect(content).toContain("'use client'");
  });

  it("should not add 'use client' for server components", async () => {
    await scaffoldComponent({
      name: "ServerComponent",
      type: "server",
    });

    const writeCall = vi.mocked(fs.writeFile).mock.calls[0];
    const content = writeCall?.[1] as string;

    expect(content).not.toContain("'use client'");
  });

  it("should include props interface", async () => {
    await scaffoldComponent({
      name: "MyComponent",
      type: "client",
      props: [
        { name: "title", type: "string" },
        { name: "count", type: "number", optional: true },
      ],
    });

    const writeCall = vi.mocked(fs.writeFile).mock.calls[0];
    const content = writeCall?.[1] as string;

    expect(content).toContain("export interface MyComponentProps");
    expect(content).toContain("title: string");
    expect(content).toContain("count?: number");
    expect(content).toContain("className?: string");
  });

  it("should include API hooks when provided", async () => {
    await scaffoldComponent({
      name: "DataDisplay",
      type: "client",
      hooks: ["useGetData", "useRefreshData"],
    });

    const writeCall = vi.mocked(fs.writeFile).mock.calls[0];
    const content = writeCall?.[1] as string;

    expect(content).toContain("import { useGetData, useRefreshData }");
    expect(content).toContain("@repo/api");
    expect(content).toContain("useQueryClient");
  });

  it("should generate query hook calls correctly", async () => {
    await scaffoldComponent({
      name: "QueryComponent",
      type: "client",
      hooks: ["useGetItems"],
    });

    const writeCall = vi.mocked(fs.writeFile).mock.calls[0];
    const content = writeCall?.[1] as string;

    expect(content).toContain("const getItems = useGetItems({");
    expect(content).toContain("query: { enabled: apiEnabled }");
    expect(content).toContain("client: { baseURL }");
  });

  it("should generate mutation hook calls correctly", async () => {
    await scaffoldComponent({
      name: "MutationComponent",
      type: "client",
      hooks: ["useCreateItem"],
    });

    const writeCall = vi.mocked(fs.writeFile).mock.calls[0];
    const content = writeCall?.[1] as string;

    expect(content).toContain("const createItem = useCreateItem({");
    expect(content).toContain("mutation: {");
    expect(content).toContain("onSuccess:");
  });

  it("should convert component name to kebab-case for filename", async () => {
    const result = await scaffoldComponent({
      name: "MyAwesomeComponent",
      type: "client",
    });

    expect(result.filePath).toContain("my-awesome-component.tsx");
  });

  it("should include cn utility import", async () => {
    await scaffoldComponent({
      name: "StyledComponent",
      type: "client",
    });

    const writeCall = vi.mocked(fs.writeFile).mock.calls[0];
    const content = writeCall?.[1] as string;

    expect(content).toContain("import { cn }");
    expect(content).toContain("@/lib/utils");
  });

  it("should use cn for className handling", async () => {
    await scaffoldComponent({
      name: "FlexibleComponent",
      type: "client",
    });

    const writeCall = vi.mocked(fs.writeFile).mock.calls[0];
    const content = writeCall?.[1] as string;

    expect(content).toContain('cn("rounded-xl border');
    expect(content).toContain("className)");
  });

  it("should return correct result structure", async () => {
    const result = await scaffoldComponent({
      name: "TestComponent",
      type: "client",
    });

    expect(result).toHaveProperty("success", true);
    expect(result).toHaveProperty("message");
    expect(result).toHaveProperty("filePath");
    expect(result).toHaveProperty("componentName", "TestComponent");
    expect(result).toHaveProperty("importPath");
  });

  it("should default location to components", async () => {
    const result = await scaffoldComponent({
      name: "DefaultLocation",
      type: "client",
    });

    expect(result.filePath).toContain("/components/");
  });

  it("should generate data display for query hooks", async () => {
    await scaffoldComponent({
      name: "DataViewer",
      type: "client",
      hooks: ["useGetData"],
    });

    const writeCall = vi.mocked(fs.writeFile).mock.calls[0];
    const content = writeCall?.[1] as string;

    expect(content).toContain("isLoading");
    expect(content).toContain("error");
    expect(content).toContain("JSON.stringify");
  });
});
