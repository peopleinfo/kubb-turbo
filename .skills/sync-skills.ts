#!/usr/bin/env tsx
/**
 * Skill Sync Utility
 *
 * Usage:
 *   pnpm tsx .skills/scripts/sync-skills.ts [command]
 *
 * Commands:
 *   list     - List all installed skills
 *   check    - Check for available updates
 *   update   - Update all skills from their sources
 *   add      - Add a new skill (interactive)
 */

import { execSync, spawnSync } from "node:child_process";
import { existsSync, readdirSync, statSync, rmSync, renameSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = dirname(fileURLToPath(import.meta.url));
const SKILLS_DIR = __dirname;
const PROJECT_ROOT = join(SKILLS_DIR, "..");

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
  isFolder: boolean;
  hasSkillMd: boolean;
}

function getInstalledSkills(): Skill[] {
  const skills: Skill[] = [];

  const entries = readdirSync(SKILLS_DIR);
  for (const entry of entries) {
    if (entry === "scripts") continue;

    const fullPath = join(SKILLS_DIR, entry);
    const stat = statSync(fullPath);

    if (stat.isDirectory()) {
      const skillMdPath = join(fullPath, "SKILL.md");
      skills.push({
        name: entry,
        path: fullPath,
        isFolder: true,
        hasSkillMd: existsSync(skillMdPath),
      });
    } else if (entry.endsWith(".md")) {
      skills.push({
        name: entry.replace(".md", ""),
        path: fullPath,
        isFolder: false,
        hasSkillMd: false,
      });
    }
  }

  return skills;
}

function listSkills(): void {
  const skills = getInstalledSkills();

  console.log("\n📚 Installed Skills\n");
  console.log("Project Skills (custom):");
  const projectSkills = skills.filter((s) => !s.isFolder);
  for (const skill of projectSkills) {
    console.log(`  📄 ${skill.name}.md`);
  }

  console.log("\nCommunity Skills (from skills.sh):");
  const communitySkills = skills.filter((s) => s.isFolder);
  for (const skill of communitySkills) {
    const status = skill.hasSkillMd ? "✓" : "⚠";
    console.log(`  📁 ${skill.name}/ ${status}`);
  }

  console.log(`\nTotal: ${skills.length} skills`);
}

function cleanupSkillsFolders(): void {
  for (const folder of AGENT_FOLDERS) {
    const skillsPath = join(PROJECT_ROOT, folder, "skills");
    if (existsSync(skillsPath)) {
      console.log(`  🧹 Removing ${folder}/skills/`);
      rmSync(skillsPath, { recursive: true, force: true });
    }
  }
}

function moveSkillsToUniversal(): void {
  for (const folder of AGENT_FOLDERS) {
    const agentPath = join(PROJECT_ROOT, folder, "skills");
    if (!existsSync(agentPath)) continue;

    const skills = readdirSync(agentPath);
    for (const skill of skills) {
      const sourcePath = join(agentPath, skill);
      const destPath = join(SKILLS_DIR, skill);

      if (!existsSync(destPath)) {
        console.log(`  📦 Moving ${skill} → .skills/`);
        renameSync(sourcePath, destPath);
      } else {
        console.log(`  🔄 Updating ${skill}`);
        rmSync(destPath, { recursive: true, force: true });
        renameSync(sourcePath, destPath);
      }
    }
  }

  cleanupSkillsFolders();
}

function installSkill(source: string, skillName?: string): void {
  console.log(`\n📥 Installing skill from ${source}...`);

  const args = ["ctx7", "skills", "install", source];
  if (skillName) args.push(skillName);

  try {
    // Run interactively
    spawnSync("npx", args, {
      cwd: PROJECT_ROOT,
      stdio: "inherit",
    });

    // Move to universal .skills folder
    console.log("\n📦 Moving to universal .skills folder...");
    moveSkillsToUniversal();

    console.log("\n✅ Done!");
  } catch (error) {
    console.error("❌ Failed to install skill:", error);
  }
}

function checkUpdates(): void {
  console.log("\n🔍 Checking for skill updates...\n");

  try {
    execSync("npx skills check", {
      cwd: PROJECT_ROOT,
      stdio: "inherit",
    });
  } catch {
    console.log("Note: Some skills may not be tracked by the skills CLI.");
    console.log(
      "To update, re-install the skill with: npx ctx7 skills install /owner/repo skill-name",
    );
  }
}

function updateAll(): void {
  console.log("\n🔄 Updating all tracked skills...\n");

  try {
    execSync("npx skills update", {
      cwd: PROJECT_ROOT,
      stdio: "inherit",
    });

    // Move any updated skills to .skills
    moveSkillsToUniversal();

    console.log("\n✅ Update complete!");
  } catch {
    console.log("\n⚠️ Some skills may need manual update.");
    console.log("Use: npx ctx7 skills install /owner/repo skill-name");
  }
}

function showHelp(): void {
  console.log(`
📚 Skill Sync Utility

Usage:
  pnpm tsx .skills/scripts/sync-skills.ts <command>

Commands:
  list              List all installed skills
  check             Check for available updates
  update            Update all skills
  add <source>      Add a skill (e.g., add /vercel/turborepo turborepo)
  cleanup           Remove agent-specific folders, move to .skills

Examples:
  pnpm tsx .skills/scripts/sync-skills.ts list
  pnpm tsx .skills/scripts/sync-skills.ts add /kubb-labs/kubb coding-style
  pnpm tsx .skills/scripts/sync-skills.ts update
`);
}

// Main
const [, , command, ...args] = process.argv;

switch (command) {
  case "list":
    listSkills();
    break;
  case "check":
    checkUpdates();
    break;
  case "update":
    updateAll();
    break;
  case "add":
    if (args.length === 0) {
      console.log("Usage: add <source> [skill-name]");
      console.log("Example: add /kubb-labs/kubb coding-style");
    } else {
      installSkill(args[0], args[1]);
    }
    break;
  case "cleanup":
    console.log("\n🧹 Cleaning up agent folders...");
    moveSkillsToUniversal();
    console.log("✅ Done!");
    break;
  default:
    showHelp();
}
