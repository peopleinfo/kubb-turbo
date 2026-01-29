/**
 * Tests for scaffold-page.ts
 */

import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { scaffoldPage } from "../../src/tools/scaffold-page.js";
import * as fs from "fs/promises";

// Mock dependencies
vi.mock("fs/promises");
vi.mock("../../src/utils/project-info.js", () => ({
  getWebAppPath: vi.fn().mockResolvedValue("/mock/apps/nextjs"),
}));

describe("scaffoldPage", () => {
  beforeEach(() => {
    vi.mocked(fs.mkdir).mockResolvedValue(undefined);
    vi.mocked(fs.writeFile).mockResolvedValue(undefined);
  });

  afterEach(() => {
    vi.clearAllMocks();
  });

  it("should create page directory", async () => {
    await scaffoldPage({
      pagePath: "dashboard",
      title: "Dashboard",
    });

    expect(fs.mkdir).toHaveBeenCalledWith("/mock/apps/nextjs/app/dashboard", {
      recursive: true,
    });
  });

  it("should create page.tsx file", async () => {
    const result = await scaffoldPage({
      pagePath: "dashboard",
      title: "Dashboard",
    });

    expect(result.success).toBe(true);
    expect(result.createdFiles).toContain(
      "/mock/apps/nextjs/app/dashboard/page.tsx",
    );

    const writeCalls = vi.mocked(fs.writeFile).mock.calls;
    const pageCall = writeCalls.find((c) =>
      c[0]?.toString().includes("page.tsx"),
    );
    expect(pageCall).toBeDefined();
  });

  it("should create component file when features provided", async () => {
    const result = await scaffoldPage({
      pagePath: "counter",
      title: "Counter Page",
      features: ["useGetCounter", "useIncrementCounter"],
    });

    expect(result.createdFiles.length).toBe(2);
    const componentFile = result.createdFiles.find((f) =>
      f.includes("-content.tsx"),
    );
    expect(componentFile).toBeDefined();
  });

  it("should include API imports for features", async () => {
    await scaffoldPage({
      pagePath: "data",
      title: "Data Page",
      features: ["useGetData"],
    });

    const writeCalls = vi.mocked(fs.writeFile).mock.calls;
    const componentCall = writeCalls.find((c) =>
      c[0]?.toString().includes("-content.tsx"),
    );
    const content = componentCall?.[1] as string;

    expect(content).toContain("import {");
    expect(content).toContain("useGetData");
    expect(content).toContain("@repo/api");
  });

  it("should include store import when includeStore is true", async () => {
    await scaffoldPage({
      pagePath: "counter",
      title: "Counter",
      includeStore: true,
    });

    const writeCalls = vi.mocked(fs.writeFile).mock.calls;
    const componentCall = writeCalls.find((c) =>
      c[0]?.toString().includes("-content.tsx"),
    );
    const content = componentCall?.[1] as string;

    expect(content).toContain("useCounterStore");
  });

  it("should generate correct component name from path", async () => {
    await scaffoldPage({
      pagePath: "user-profile",
      title: "User Profile",
    });

    const writeCalls = vi.mocked(fs.writeFile).mock.calls;
    const pageCall = writeCalls.find((c) =>
      c[0]?.toString().includes("page.tsx"),
    );
    const content = pageCall?.[1] as string;

    expect(content).toContain("UserProfileContent");
    expect(content).toContain("UserProfilePage");
  });

  it("should handle nested paths", async () => {
    const result = await scaffoldPage({
      pagePath: "settings/account",
      title: "Account Settings",
    });

    expect(fs.mkdir).toHaveBeenCalledWith(
      "/mock/apps/nextjs/app/settings/account",
      { recursive: true },
    );
    expect(result.pagePath).toBe("/app/settings/account");
  });

  it("should return correct result structure", async () => {
    const result = await scaffoldPage({
      pagePath: "test",
      title: "Test Page",
    });

    expect(result).toHaveProperty("success", true);
    expect(result).toHaveProperty("message");
    expect(result).toHaveProperty("createdFiles");
    expect(result).toHaveProperty("pagePath");
    expect(Array.isArray(result.createdFiles)).toBe(true);
  });

  it("should generate loading states for query hooks", async () => {
    await scaffoldPage({
      pagePath: "data",
      title: "Data",
      features: ["useGetData"],
    });

    const writeCalls = vi.mocked(fs.writeFile).mock.calls;
    const componentCall = writeCalls.find((c) =>
      c[0]?.toString().includes("-content.tsx"),
    );
    const content = componentCall?.[1] as string;

    expect(content).toContain("isLoading");
    expect(content).toContain("Loading...");
  });

  it("should generate action buttons for mutation hooks", async () => {
    await scaffoldPage({
      pagePath: "actions",
      title: "Actions",
      features: ["useCreateItem"],
    });

    const writeCalls = vi.mocked(fs.writeFile).mock.calls;
    const componentCall = writeCalls.find((c) =>
      c[0]?.toString().includes("-content.tsx"),
    );
    const content = componentCall?.[1] as string;

    expect(content).toContain("Button");
    expect(content).toContain("onClick");
    expect(content).toContain("isPending");
  });
});
