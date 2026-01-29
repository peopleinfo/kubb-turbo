/**
 * Tests for analyze-payload.ts
 */

import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { analyzePayload } from "../../src/tools/analyze-payload.js";
import * as fs from "fs/promises";

// Mock the dependencies
vi.mock("fs/promises");
vi.mock("../../src/utils/project-info.js", () => ({
  getGeneratedPath: vi.fn().mockResolvedValue("/mock/path/gen"),
}));

const mockHookContent = `
import { useQuery } from '@tanstack/react-query';
import { getCounter } from '../clients/getCounter';

export const getCounterQueryKey = () => ['getCounter'];

export function useGetCounter(options) {
  return useQuery({
    queryKey: getCounterQueryKey(),
    queryFn: () => getCounter(options),
    ...options,
  });
}
`;

const mockMutationHookContent = `
import { useMutation } from '@tanstack/react-query';
import { incrementCounter } from '../clients/incrementCounter';

export const incrementCounterMutationKey = () => ['incrementCounter'];

export function useIncrementCounter(options) {
  return useMutation({
    mutationKey: incrementCounterMutationKey(),
    mutationFn: (data) => incrementCounter(data),
    ...options,
  });
}
`;

const mockTypeContent = `
export type GetCounterResponse = {
  value: number;
  lastUpdated?: string;
}
`;

describe("analyzePayload", () => {
  beforeEach(() => {
    vi.mocked(fs.readdir).mockImplementation(async (path: any) => {
      if (path.includes("hooks")) {
        return ["useGetCounter.ts", "useIncrementCounter.ts"] as any;
      }
      if (path.includes("types")) {
        return ["GetCounterResponse.ts", "IncrementCounterRequest.ts"] as any;
      }
      return [] as any;
    });
  });

  afterEach(() => {
    vi.clearAllMocks();
  });

  it("should analyze a query hook", async () => {
    vi.mocked(fs.readFile).mockImplementation(async (path: any) => {
      if (path.includes("hooks")) return mockHookContent;
      if (path.includes("types")) return mockTypeContent;
      return "";
    });

    const result = await analyzePayload("useGetCounter");

    expect(result.hookName).toBe("useGetCounter");
    expect(result.hookType).toBe("query");
    expect(result.queryKey).toBe("getCounterQueryKey");
    expect(result.usage).toContain("useGetCounter");
  });

  it("should analyze a mutation hook", async () => {
    vi.mocked(fs.readFile).mockImplementation(async (path: any) => {
      if (path.includes("hooks")) return mockMutationHookContent;
      if (path.includes("types")) return mockTypeContent;
      return "";
    });

    const result = await analyzePayload("useIncrementCounter");

    expect(result.hookName).toBe("useIncrementCounter");
    expect(result.hookType).toBe("mutation");
    expect(result.mutationKey).toBe("incrementCounterMutationKey");
    expect(result.usage).toContain("mutation.mutate");
  });

  it("should add use prefix if missing", async () => {
    vi.mocked(fs.readFile).mockImplementation(async (path: any) => {
      if (path.includes("hooks")) return mockHookContent;
      if (path.includes("types")) return mockTypeContent;
      return "";
    });

    const result = await analyzePayload("GetCounter");

    expect(result.hookName).toBe("useGetCounter");
  });

  it("should throw error for non-existent hook", async () => {
    vi.mocked(fs.readdir).mockImplementation(async (path: any) => {
      if (path.includes("hooks")) {
        return ["useGetCounter.ts"] as any;
      }
      return [] as any;
    });

    await expect(analyzePayload("useNonExistent")).rejects.toThrow(
      /not found/i,
    );
  });

  it("should generate correct usage example for query", async () => {
    vi.mocked(fs.readFile).mockImplementation(async (path: any) => {
      if (path.includes("hooks")) return mockHookContent;
      if (path.includes("types")) return mockTypeContent;
      return "";
    });

    const result = await analyzePayload("useGetCounter");

    expect(result.usage).toContain("data, isLoading, error, refetch");
    expect(result.usage).toContain("query: { enabled: true }");
  });

  it("should generate correct usage example for mutation", async () => {
    vi.mocked(fs.readFile).mockImplementation(async (path: any) => {
      if (path.includes("hooks")) return mockMutationHookContent;
      if (path.includes("types")) return mockTypeContent;
      return "";
    });

    const result = await analyzePayload("useIncrementCounter");

    expect(result.usage).toContain("onSuccess");
    expect(result.usage).toContain("onError");
  });
});
