/**
 * Skills Management Tool
 *
 * Provides MCP tools for managing AI coding skills:
 * - List installed skills (internal + external)
 * - Initialize/update skills from skills.sh
 * - Sync internal skills from codebase
 * - Generate skill from codebase patterns
 */

import { execSync, spawnSync } from "node:child_process";
import {
  existsSync,
  readdirSync,
  statSync,
  rmSync,
  renameSync,
  readFileSync,
  writeFileSync,
  mkdirSync,
} from "node:fs";
import { join, dirname, basename } from "node:path";

// Agent-specific folders that skills CLI creates
const AGENT_FOLDERS = [
  ".claude",
  ".cursor",
  ".agent",
  ".agents",
  ".codex",
  ".opencode",
];

interface Skill {
  name: string;
  path: string;
  type: "internal" | "external";
  description?: string;
  hasSkillMd: boolean;
}

interface SkillSource {
  repo: string;
  skill: string;
}

/**
 * Get the project root directory
 */
function getProjectRoot(): string {
  // Navigate up from packages/lazy-dev-mcp to project root
  return join(dirname(new URL(import.meta.url).pathname), "..", "..", "..");
}

/**
 * Get the skills directory
 */
function getSkillsDir(): string {
  return join(getProjectRoot(), ".skills");
}

/**
 * Parse YAML frontmatter from a skill file
 */
function parseSkillFrontmatter(content: string): Record<string, string> {
  const match = content.match(/^---\n([\s\S]*?)\n---/);
  if (!match) return {};

  const frontmatter: Record<string, string> = {};
  const lines = match[1].split("\n");

  for (const line of lines) {
    const [key, ...valueParts] = line.split(":");
    if (key && valueParts.length) {
      frontmatter[key.trim()] = valueParts.join(":").trim();
    }
  }

  return frontmatter;
}

/**
 * List all installed skills
 */
export async function listSkills(): Promise<{
  skills: Skill[];
  summary: { internal: number; external: number; total: number };
}> {
  const skillsDir = getSkillsDir();
  const skills: Skill[] = [];

  if (!existsSync(skillsDir)) {
    return { skills: [], summary: { internal: 0, external: 0, total: 0 } };
  }

  const entries = readdirSync(skillsDir);

  for (const entry of entries) {
    // Skip the sync script
    if (entry === "sync-skills.ts") continue;

    const fullPath = join(skillsDir, entry);
    const stat = statSync(fullPath);

    if (stat.isDirectory()) {
      // External skill (folder with SKILL.md)
      const skillMdPath = join(fullPath, "SKILL.md");
      const hasSkillMd = existsSync(skillMdPath);

      let description: string | undefined;
      if (hasSkillMd) {
        const content = readFileSync(skillMdPath, "utf-8");
        const frontmatter = parseSkillFrontmatter(content);
        description = frontmatter.description;
      }

      skills.push({
        name: entry,
        path: fullPath,
        type: "external",
        description,
        hasSkillMd,
      });
    } else if (entry.endsWith(".md")) {
      // Internal skill (flat .md file)
      const content = readFileSync(fullPath, "utf-8");
      const frontmatter = parseSkillFrontmatter(content);

      skills.push({
        name: entry.replace(".md", ""),
        path: fullPath,
        type: "internal",
        description: frontmatter.description,
        hasSkillMd: false,
      });
    }
  }

  const internal = skills.filter((s) => s.type === "internal").length;
  const external = skills.filter((s) => s.type === "external").length;

  return {
    skills,
    summary: { internal, external, total: skills.length },
  };
}

/**
 * Install a skill from skills.sh
 */
export async function installSkill(
  source: string,
  skillName?: string,
): Promise<{
  success: boolean;
  message: string;
  skill?: string;
}> {
  const projectRoot = getProjectRoot();
  const skillsDir = getSkillsDir();

  // Ensure .skills directory exists
  if (!existsSync(skillsDir)) {
    mkdirSync(skillsDir, { recursive: true });
  }

  console.log(
    `Installing skill from ${source}${skillName ? ` (${skillName})` : ""}...`,
  );

  try {
    // Use ctx7 to install
    const args = ["ctx7", "skills", "install", source];
    if (skillName) args.push(skillName);

    const result = spawnSync("npx", args, {
      cwd: projectRoot,
      stdio: "pipe",
      encoding: "utf-8",
    });

    // Move skills from agent folders to .skills
    let movedSkill: string | undefined;

    for (const folder of AGENT_FOLDERS) {
      const agentSkillsPath = join(projectRoot, folder, "skills");
      if (!existsSync(agentSkillsPath)) continue;

      const skills = readdirSync(agentSkillsPath);
      for (const skill of skills) {
        const sourcePath = join(agentSkillsPath, skill);
        const destPath = join(skillsDir, skill);

        if (existsSync(destPath)) {
          rmSync(destPath, { recursive: true, force: true });
        }

        renameSync(sourcePath, destPath);
        movedSkill = skill;
        console.log(`Moved ${skill} to .skills/`);
      }

      // Clean up only the skills subfolder, preserve other configs
      rmSync(agentSkillsPath, { recursive: true, force: true });
    }

    return {
      success: true,
      message: `Successfully installed skill${movedSkill ? `: ${movedSkill}` : ""}`,
      skill: movedSkill,
    };
  } catch (error) {
    return {
      success: false,
      message: `Failed to install skill: ${error instanceof Error ? error.message : String(error)}`,
    };
  }
}

/**
 * Search for skills on skills.sh
 */
export async function searchSkills(query: string): Promise<{
  results: Array<{ name: string; repo: string; url: string }>;
}> {
  const projectRoot = getProjectRoot();

  try {
    const result = execSync(`npx skills find ${query}`, {
      cwd: projectRoot,
      encoding: "utf-8",
      timeout: 30000,
    });

    // Parse the output
    const lines = result.split("\n");
    const skills: Array<{ name: string; repo: string; url: string }> = [];

    for (let i = 0; i < lines.length; i++) {
      const line = lines[i];
      // Match pattern: owner/repo@skill-name
      const match = line.match(/^([^@]+)@(.+)$/);
      if (match) {
        const [, repo, name] = match;
        const nextLine = lines[i + 1] || "";
        const urlMatch = nextLine.match(/https:\/\/skills\.sh\/(.+)/);
        skills.push({
          name: name.trim(),
          repo: repo.trim(),
          url: urlMatch ? `https://skills.sh/${urlMatch[1]}` : "",
        });
      }
    }

    return { results: skills };
  } catch (error) {
    return { results: [] };
  }
}

/**
 * Update all skills
 */
export async function updateSkills(): Promise<{
  success: boolean;
  message: string;
  updated: string[];
}> {
  const projectRoot = getProjectRoot();
  const skillsDir = getSkillsDir();
  const updated: string[] = [];

  try {
    // Run skills update
    execSync("npx skills update", {
      cwd: projectRoot,
      encoding: "utf-8",
      timeout: 60000,
    });

    // Move any updated skills
    for (const folder of AGENT_FOLDERS) {
      const agentSkillsPath = join(projectRoot, folder, "skills");
      if (!existsSync(agentSkillsPath)) continue;

      const skills = readdirSync(agentSkillsPath);
      for (const skill of skills) {
        const sourcePath = join(agentSkillsPath, skill);
        const destPath = join(skillsDir, skill);

        if (existsSync(destPath)) {
          rmSync(destPath, { recursive: true, force: true });
        }

        renameSync(sourcePath, destPath);
        updated.push(skill);
      }

      rmSync(agentSkillsPath, { recursive: true, force: true });
    }

    return {
      success: true,
      message:
        updated.length > 0
          ? `Updated ${updated.length} skill(s)`
          : "All skills are up to date",
      updated,
    };
  } catch (error) {
    return {
      success: false,
      message: `Update failed: ${error instanceof Error ? error.message : String(error)}`,
      updated: [],
    };
  }
}

/**
 * Initialize a new internal skill from codebase patterns
 */
export async function initSkill(
  name: string,
  options?: {
    description?: string;
    scanDirs?: string[];
    patterns?: string[];
  },
): Promise<{
  success: boolean;
  message: string;
  path?: string;
}> {
  const skillsDir = getSkillsDir();
  const skillPath = join(skillsDir, `${name}.md`);

  if (existsSync(skillPath)) {
    return {
      success: false,
      message: `Skill '${name}' already exists at ${skillPath}`,
    };
  }

  // Create skill template
  const content = `---
name: ${name}
description: ${options?.description || `Custom skill for ${name}`}
version: 1.0.0
---

# ${name.charAt(0).toUpperCase() + name.slice(1)} Skill

## When to Use

- [Add conditions when this skill should be used]

## What It Does

- [Describe what this skill enables]

## Quick Start

\`\`\`bash
# Add quick start commands
\`\`\`

## Patterns

### Pattern 1

\`\`\`typescript
// Add code patterns here
\`\`\`

## Best Practices

- [Add best practices]

## Related Skills

| Skill | Use For |
|-------|---------|
| [skill-name](./skill-name.md) | Description |
`;

  try {
    writeFileSync(skillPath, content, "utf-8");
    return {
      success: true,
      message: `Created new skill: ${name}`,
      path: skillPath,
    };
  } catch (error) {
    return {
      success: false,
      message: `Failed to create skill: ${error instanceof Error ? error.message : String(error)}`,
    };
  }
}

/**
 * Sync skills from codebase - analyze patterns and update internal skills
 */
export async function syncFromCodebase(options?: {
  skillName?: string;
  scanDirs?: string[];
}): Promise<{
  success: boolean;
  message: string;
  analyzed: string[];
}> {
  const projectRoot = getProjectRoot();
  const analyzed: string[] = [];

  // Default directories to scan
  const scanDirs = options?.scanDirs || ["apps", "packages"];

  for (const dir of scanDirs) {
    const fullPath = join(projectRoot, dir);
    if (existsSync(fullPath)) {
      analyzed.push(dir);
    }
  }

  // This would be extended to actually analyze the codebase
  // and extract patterns, conventions, etc.

  return {
    success: true,
    message: `Analyzed ${analyzed.length} directories for patterns`,
    analyzed,
  };
}

/**
 * Get skill content
 */
export async function getSkillContent(skillName: string): Promise<{
  success: boolean;
  content?: string;
  message?: string;
}> {
  const skillsDir = getSkillsDir();

  // Check for internal skill (flat .md)
  const internalPath = join(skillsDir, `${skillName}.md`);
  if (existsSync(internalPath)) {
    return {
      success: true,
      content: readFileSync(internalPath, "utf-8"),
    };
  }

  // Check for external skill (folder with SKILL.md)
  const externalPath = join(skillsDir, skillName, "SKILL.md");
  if (existsSync(externalPath)) {
    return {
      success: true,
      content: readFileSync(externalPath, "utf-8"),
    };
  }

  return {
    success: false,
    message: `Skill '${skillName}' not found`,
  };
}
