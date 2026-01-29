/**
 * Tests for manage-skills.ts
 */

import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import {
  listSkills,
  installSkill,
  searchSkills,
  updateSkills,
  initSkill,
  getSkillContent,
} from "../../src/tools/manage-skills.js";
import * as fs from "node:fs";
import * as childProcess from "node:child_process";

// Mock dependencies
vi.mock("node:fs");
vi.mock("node:child_process");

// Mock URL for getProjectRoot
const mockProjectRoot = "/mock/project";
vi.mock("node:url", () => ({
  fileURLToPath: vi.fn(
    () => `${mockProjectRoot}/packages/lazy-dev-mcp/src/tools/manage-skills.ts`,
  ),
}));

describe("listSkills", () => {
  beforeEach(() => {
    vi.mocked(fs.existsSync).mockReturnValue(true);
    vi.mocked(fs.readdirSync).mockReturnValue([
      "api-development.md",
      "frontend-development.md",
      "turborepo",
      "biome",
    ] as any);
    vi.mocked(fs.statSync).mockImplementation((path: any) => {
      const isDir = !path.toString().endsWith(".md");
      return {
        isDirectory: () => isDir,
        isFile: () => !isDir,
      } as any;
    });
    vi.mocked(fs.readFileSync).mockReturnValue(`---
name: Test Skill
description: A test skill
---
# Test Skill
`);
  });

  afterEach(() => {
    vi.clearAllMocks();
  });

  it("should list all installed skills", async () => {
    const result = await listSkills();

    expect(result.skills.length).toBe(4);
    expect(result.summary.internal).toBe(2);
    expect(result.summary.external).toBe(2);
    expect(result.summary.total).toBe(4);
  });

  it("should identify internal skills correctly", async () => {
    const result = await listSkills();

    const internal = result.skills.filter((s) => s.type === "internal");
    expect(internal.length).toBe(2);
    expect(internal.map((s) => s.name)).toContain("api-development");
    expect(internal.map((s) => s.name)).toContain("frontend-development");
  });

  it("should identify external skills correctly", async () => {
    vi.mocked(fs.existsSync).mockImplementation((path: any) => {
      return true;
    });

    const result = await listSkills();

    const external = result.skills.filter((s) => s.type === "external");
    expect(external.length).toBe(2);
    expect(external.map((s) => s.name)).toContain("turborepo");
    expect(external.map((s) => s.name)).toContain("biome");
  });

  it("should return empty when skills directory does not exist", async () => {
    vi.mocked(fs.existsSync).mockReturnValue(false);

    const result = await listSkills();

    expect(result.skills).toEqual([]);
    expect(result.summary.total).toBe(0);
  });

  it("should skip sync-skills.ts file", async () => {
    vi.mocked(fs.readdirSync).mockReturnValue([
      "sync-skills.ts",
      "api-development.md",
    ] as any);

    const result = await listSkills();

    expect(result.skills.length).toBe(1);
    expect(result.skills[0]?.name).toBe("api-development");
  });
});

describe("initSkill", () => {
  beforeEach(() => {
    vi.mocked(fs.existsSync).mockReturnValue(false);
    vi.mocked(fs.writeFileSync).mockReturnValue(undefined);
    vi.mocked(fs.mkdirSync).mockReturnValue(undefined);
  });

  afterEach(() => {
    vi.clearAllMocks();
  });

  it("should create a new skill file", async () => {
    const result = await initSkill("testing-patterns", {
      description: "Testing patterns for the project",
    });

    expect(result.success).toBe(true);
    expect(result.path).toContain("testing-patterns.md");
    expect(fs.writeFileSync).toHaveBeenCalled();
  });

  it("should fail if skill already exists", async () => {
    vi.mocked(fs.existsSync).mockReturnValue(true);

    const result = await initSkill("existing-skill");

    expect(result.success).toBe(false);
    expect(result.message).toContain("already exists");
  });

  it("should include skill name in template", async () => {
    await initSkill("my-skill", { description: "My custom skill" });

    const writeCall = vi.mocked(fs.writeFileSync).mock.calls[0];
    const content = writeCall?.[1] as string;

    expect(content).toContain("name: my-skill");
    expect(content).toContain("description: My custom skill");
    expect(content).toContain("# My-skill Skill");
  });

  it("should use default description if not provided", async () => {
    await initSkill("new-skill");

    const writeCall = vi.mocked(fs.writeFileSync).mock.calls[0];
    const content = writeCall?.[1] as string;

    expect(content).toContain("description: Custom skill for new-skill");
  });
});

describe("getSkillContent", () => {
  afterEach(() => {
    vi.clearAllMocks();
  });

  it("should return internal skill content", async () => {
    vi.mocked(fs.existsSync).mockImplementation((path: any) => {
      return path.toString().endsWith("api-development.md");
    });
    vi.mocked(fs.readFileSync).mockReturnValue("# API Development Skill");

    const result = await getSkillContent("api-development");

    expect(result.success).toBe(true);
    expect(result.content).toBe("# API Development Skill");
  });

  it("should return external skill content", async () => {
    vi.mocked(fs.existsSync).mockImplementation((path: any) => {
      return path.toString().includes("turborepo/SKILL.md");
    });
    vi.mocked(fs.readFileSync).mockReturnValue("# Turborepo Skill");

    const result = await getSkillContent("turborepo");

    expect(result.success).toBe(true);
    expect(result.content).toBe("# Turborepo Skill");
  });

  it("should return error for non-existent skill", async () => {
    vi.mocked(fs.existsSync).mockReturnValue(false);

    const result = await getSkillContent("non-existent");

    expect(result.success).toBe(false);
    expect(result.message).toContain("not found");
  });
});

describe("searchSkills", () => {
  afterEach(() => {
    vi.clearAllMocks();
  });

  it("should return search results", async () => {
    vi.mocked(childProcess.execSync).mockReturnValue(
      Buffer.from(`
vercel/turborepo@turborepo
  https://skills.sh/vercel/turborepo
    `),
    );

    const result = await searchSkills("turborepo");

    expect(result.results).toBeDefined();
  });

  it("should handle empty results", async () => {
    vi.mocked(childProcess.execSync).mockReturnValue(Buffer.from(""));

    const result = await searchSkills("nonexistentskill");

    expect(result.results).toEqual([]);
  });

  it("should handle search errors gracefully", async () => {
    vi.mocked(childProcess.execSync).mockImplementation(() => {
      throw new Error("Command failed");
    });

    const result = await searchSkills("test");

    expect(result.results).toEqual([]);
  });
});

describe("updateSkills", () => {
  beforeEach(() => {
    vi.mocked(fs.existsSync).mockReturnValue(false);
    vi.mocked(childProcess.execSync).mockReturnValue(
      Buffer.from("All skills up to date"),
    );
  });

  afterEach(() => {
    vi.clearAllMocks();
  });

  it("should run update command", async () => {
    const result = await updateSkills();

    expect(result.success).toBe(true);
    expect(childProcess.execSync).toHaveBeenCalledWith(
      "npx skills update",
      expect.any(Object),
    );
  });

  it("should report when skills are up to date", async () => {
    const result = await updateSkills();

    expect(result.message).toContain("up to date");
    expect(result.updated).toEqual([]);
  });
});

describe("installSkill", () => {
  beforeEach(() => {
    vi.mocked(fs.existsSync).mockReturnValue(false);
    vi.mocked(fs.mkdirSync).mockReturnValue(undefined);
    vi.mocked(childProcess.spawnSync).mockReturnValue({
      status: 0,
      stdout: Buffer.from("Installed successfully"),
      stderr: Buffer.from(""),
      pid: 1234,
      output: [],
      signal: null,
    });
  });

  afterEach(() => {
    vi.clearAllMocks();
  });

  it("should install skill from source", async () => {
    const result = await installSkill("/vercel/turborepo", "turborepo");

    expect(result.success).toBe(true);
    expect(childProcess.spawnSync).toHaveBeenCalledWith(
      "npx",
      ["ctx7", "skills", "install", "/vercel/turborepo", "turborepo"],
      expect.any(Object),
    );
  });

  it("should work without skill name", async () => {
    const result = await installSkill("/vercel/turborepo");

    expect(result.success).toBe(true);
    expect(childProcess.spawnSync).toHaveBeenCalledWith(
      "npx",
      ["ctx7", "skills", "install", "/vercel/turborepo"],
      expect.any(Object),
    );
  });

  it("should create skills directory if not exists", async () => {
    vi.mocked(fs.existsSync).mockReturnValue(false);

    await installSkill("/test/skill");

    expect(fs.mkdirSync).toHaveBeenCalled();
  });
});
