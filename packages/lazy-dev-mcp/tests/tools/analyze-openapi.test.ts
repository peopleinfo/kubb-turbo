/**
 * Tests for analyze-openapi.ts
 */

import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { analyzeOpenAPI, getEndpointInfo } from "../../src/tools/analyze-openapi.js";
import * as fs from "fs/promises";

// Mock the dependencies
vi.mock("fs/promises");
vi.mock("../../src/utils/project-info.js", () => ({
  getOpenAPIPath: vi.fn().mockResolvedValue("/mock/path/openapi.yaml"),
}));

const mockOpenAPISpec = `
openapi: 3.0.0
info:
  title: Test API
  version: 1.0.0
servers:
  - url: http://localhost:3001
paths:
  /v1/counter:
    get:
      operationId: getCounter
      summary: Get counter value
      responses:
        '200':
          description: OK
          content:
            application/json:
              schema:
                $ref: '#/components/schemas/Counter'
    post:
      operationId: incrementCounter
      summary: Increment counter
      requestBody:
        required: true
        content:
          application/json:
            schema:
              $ref: '#/components/schemas/IncrementRequest'
      responses:
        '200':
          description: OK
          content:
            application/json:
              schema:
                $ref: '#/components/schemas/Counter'
  /v1/users/{id}:
    get:
      operationId: getUserById
      summary: Get user by ID
      responses:
        '200':
          description: OK
components:
  schemas:
    Counter:
      type: object
      properties:
        value:
          type: number
        lastUpdated:
          type: string
      required:
        - value
    IncrementRequest:
      type: object
      properties:
        amount:
          type: number
`;

describe("analyzeOpenAPI", () => {
  beforeEach(() => {
    vi.mocked(fs.readFile).mockResolvedValue(mockOpenAPISpec);
  });

  afterEach(() => {
    vi.clearAllMocks();
  });

  it("should parse OpenAPI spec and return endpoints", async () => {
    const result = await analyzeOpenAPI("");

    expect(result.title).toBe("Test API");
    expect(result.version).toBe("1.0.0");
    expect(result.servers).toContain("http://localhost:3001");
    expect(result.endpoints.length).toBe(3);
  });

  it("should extract correct endpoint information", async () => {
    const result = await analyzeOpenAPI("");

    const getCounter = result.endpoints.find(
      (e) => e.operationId === "getCounter",
    );
    expect(getCounter).toBeDefined();
    expect(getCounter?.method).toBe("GET");
    expect(getCounter?.path).toBe("/v1/counter");
    expect(getCounter?.summary).toBe("Get counter value");
    expect(getCounter?.generatedHook).toBe("useGetCounter");
  });

  it("should extract mutation hook name correctly", async () => {
    const result = await analyzeOpenAPI("");

    const increment = result.endpoints.find(
      (e) => e.operationId === "incrementCounter",
    );
    expect(increment).toBeDefined();
    expect(increment?.method).toBe("POST");
    expect(increment?.generatedHook).toBe("useIncrementCounter");
    expect(increment?.requestBody).toBeDefined();
    expect(increment?.requestBody?.schema).toBe("IncrementRequest");
  });

  it("should filter endpoints by path", async () => {
    const result = await analyzeOpenAPI("user");

    expect(result.endpoints.length).toBe(1);
    expect(result.endpoints[0]?.path).toBe("/v1/users/{id}");
  });

  it("should parse schemas correctly", async () => {
    const result = await analyzeOpenAPI("");

    expect(result.schemas.length).toBe(2);
    const counterSchema = result.schemas.find((s) => s.name === "Counter");
    expect(counterSchema).toBeDefined();
    expect(counterSchema?.properties.length).toBe(2);
    expect(
      counterSchema?.properties.find((p) => p.name === "value")?.required,
    ).toBe(true);
  });

  it("should return correct summary", async () => {
    const result = await analyzeOpenAPI("");

    expect(result.summary.totalEndpoints).toBe(3);
    expect(result.summary.totalSchemas).toBe(2);
    expect(result.summary.methods.GET).toBe(2);
    expect(result.summary.methods.POST).toBe(1);
  });
});

describe("getEndpointInfo", () => {
  beforeEach(() => {
    vi.mocked(fs.readFile).mockResolvedValue(mockOpenAPISpec);
  });

  afterEach(() => {
    vi.clearAllMocks();
  });

  it("should return endpoint info for valid operationId", async () => {
    const result = await getEndpointInfo("getCounter");

    expect(result).not.toBeNull();
    expect(result?.operationId).toBe("getCounter");
    expect(result?.path).toBe("/v1/counter");
  });

  it("should return null for non-existent operationId", async () => {
    const result = await getEndpointInfo("nonExistent");

    expect(result).toBeNull();
  });
});
