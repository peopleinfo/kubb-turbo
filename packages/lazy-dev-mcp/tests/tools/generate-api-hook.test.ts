/**
 * Tests for generate-api-hook.ts
 */

import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { generateApiHook } from "../../src/tools/generate-api-hook.js";
import * as fs from "fs/promises";
import * as childProcess from "child_process";
import { promisify } from "util";

// Mock dependencies
vi.mock("fs/promises");
vi.mock("util", async () => {
  const actual = await vi.importActual("util");
  return {
    ...actual,
    promisify: vi.fn(() =>
      vi.fn().mockResolvedValue({ stdout: "Codegen success", stderr: "" }),
    ),
  };
});
vi.mock("child_process");
vi.mock("../../src/utils/project-info.js", () => ({
  getOpenAPIPath: vi.fn().mockResolvedValue("/mock/path/openapi.yaml"),
  getProjectInfo: vi.fn().mockResolvedValue({ root: "/mock/project" }),
}));

const mockOpenAPISpec = `
openapi: 3.0.0
info:
  title: Test API
  version: 1.0.0
paths:
  /v1/counter:
    get:
      operationId: getCounter
      summary: Get counter
      responses:
        '200':
          description: OK
components:
  schemas: {}
`;

describe("generateApiHook", () => {
  beforeEach(() => {
    vi.mocked(fs.readFile).mockResolvedValue(mockOpenAPISpec);
    vi.mocked(fs.writeFile).mockResolvedValue(undefined);
  });

  afterEach(() => {
    vi.clearAllMocks();
  });

  it("should validate endpoint starts with /", async () => {
    await expect(
      generateApiHook({
        endpoint: "v1/users",
        method: "GET",
        operationId: "getUsers",
        summary: "Get users",
      }),
    ).rejects.toThrow("Endpoint must start with /");
  });

  it("should validate operationId is camelCase", async () => {
    await expect(
      generateApiHook({
        endpoint: "/v1/users",
        method: "GET",
        operationId: "GET_USERS",
        summary: "Get users",
      }),
    ).rejects.toThrow("operationId must be camelCase");
  });

  it("should generate GET hook correctly", async () => {
    const result = await generateApiHook({
      endpoint: "/v1/users",
      method: "GET",
      operationId: "getUsers",
      summary: "Get all users",
    });

    expect(result.success).toBe(true);
    expect(result.hookName).toBe("useGetUsers");
    expect(result.endpoint).toBe("/v1/users");
    expect(result.method).toBe("GET");
    expect(result.usage).toContain("useGetUsers");
  });

  it("should generate POST hook correctly", async () => {
    const result = await generateApiHook({
      endpoint: "/v1/users",
      method: "POST",
      operationId: "createUser",
      summary: "Create a user",
      requestSchema: {
        type: "object",
        properties: {
          name: { type: "string" },
          email: { type: "string" },
        },
        required: ["name", "email"],
      },
    });

    expect(result.success).toBe(true);
    expect(result.hookName).toBe("useCreateUser");
    expect(result.method).toBe("POST");
    expect(result.usage).toContain("mutation.mutate");
  });

  it("should write updated spec to file", async () => {
    await generateApiHook({
      endpoint: "/v1/products",
      method: "GET",
      operationId: "getProducts",
      summary: "Get products",
    });

    expect(fs.writeFile).toHaveBeenCalled();
    const writeCall = vi.mocked(fs.writeFile).mock.calls[0];
    expect(writeCall?.[0]).toBe("/mock/path/openapi.yaml");
    expect(writeCall?.[1]).toContain("getProducts");
  });

  it("should include response schema", async () => {
    await generateApiHook({
      endpoint: "/v1/items",
      method: "GET",
      operationId: "getItems",
      summary: "Get items",
      responseSchema: {
        type: "array",
        items: {
          type: "object",
          properties: {
            id: { type: "string" },
            name: { type: "string" },
          },
        },
      },
    });

    const writeCall = vi.mocked(fs.writeFile).mock.calls[0];
    const writtenContent = writeCall?.[1] as string;
    expect(writtenContent).toContain("GetItemsResponse");
  });

  it("should generate usage example for query", async () => {
    const result = await generateApiHook({
      endpoint: "/v1/data",
      method: "GET",
      operationId: "getData",
      summary: "Get data",
    });

    expect(result.usage).toContain("data, isLoading, error");
    expect(result.usage).toContain("query: { enabled:");
  });

  it("should generate usage example for mutation", async () => {
    const result = await generateApiHook({
      endpoint: "/v1/data",
      method: "POST",
      operationId: "createData",
      summary: "Create data",
      requestSchema: { type: "object", properties: {} },
    });

    expect(result.usage).toContain("useQueryClient");
    expect(result.usage).toContain("onSuccess");
    expect(result.usage).toContain("mutation.mutate");
  });
});
