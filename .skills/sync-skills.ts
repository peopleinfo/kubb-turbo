#!/usr/bin/env tsx
/**
 * Skill Sync Utility
 *
 * Usage:
 *   pnpm tsx .skills/sync-skills.ts [command]
 *
 * Commands:
 *   list       - List all installed skills
 *   check      - Check for available updates
 *   update     - Update all skills from their sources
 *   add        - Add a new skill (interactive)
 *   sync2agent - Sync skills to agent-specific folders via symlinks
 */

import { execSync, spawnSync } from "node:child_process";
import {
  existsSync,
  lstatSync,
  mkdirSync,
  readdirSync,
  readlinkSync,
  renameSync,
  rmSync,
  statSync,
  symlinkSync,
  unlinkSync,
} from "node:fs";
import { dirname, join, relative } from "node:path";
import { createInterface } from "node:readline";
import { fileURLToPath } from "node:url";

const __dirname = dirname(fileURLToPath(import.meta.url));
const SKILLS_DIR = __dirname;
const PROJECT_ROOT = join(SKILLS_DIR, "..");

// Agent-specific folders that skills CLI creates
const AGENT_FOLDERS = [
  ".claude",
  ".cursor",
  ".agent", // Antigravity, generic agents
  ".gemini",
  ".trae",
  ".codex",
  ".opencode",
  ".copilot",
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
    // Skip non-skill files/folders
    if (entry === "scripts" || entry.startsWith("sync-")) continue;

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

/**
 * Prompt user to select an agent interactively
 */
async function promptAgentSelection(): Promise<string | null> {
  const rl = createInterface({
    input: process.stdin,
    output: process.stdout,
  });

  return new Promise((resolve) => {
    console.log(`\n🔗 Skill Sync - Choose your IDE/CLI\n`);
    console.log(`Available agents:`);
    AGENT_FOLDERS.forEach((folder, index) => {
      console.log(`  ${index + 1}. ${folder.slice(1).padEnd(10)} (${folder}/skills/)`);
    });
    console.log();

    rl.question("Enter number or agent name: ", (answer: string) => {
      rl.close();

      const trimmed = answer.trim();
      if (!trimmed) {
        resolve(null);
        return;
      }

      // Check if it's a number
      const num = parseInt(trimmed, 10);
      if (!Number.isNaN(num) && num >= 1 && num <= AGENT_FOLDERS.length) {
        resolve(AGENT_FOLDERS[num - 1]);
        return;
      }

      // Check if it's a valid agent name
      const normalizedName = trimmed.startsWith(".") ? trimmed : `.${trimmed}`;
      if (AGENT_FOLDERS.includes(normalizedName)) {
        resolve(normalizedName);
        return;
      }

      console.log(`\n❌ Invalid selection: ${trimmed}`);
      resolve(null);
    });
  });
}

/**
 * Perform the actual sync operation
 */
function performSync(agentFolder: string): void {
  console.log(`\n🔗 Syncing skills to ${agentFolder}/...\n`);

  const skills = getInstalledSkills();
  let syncedCount = 0;
  let skippedCount = 0;

  const agentPath = join(PROJECT_ROOT, agentFolder);
  const agentSkillsPath = join(agentPath, "skills");

  // Create agent folder if it doesn't exist
  if (!existsSync(agentPath)) {
    mkdirSync(agentPath, { recursive: true });
    console.log(`  📁 Created ${agentFolder}/`);
  }

  // Create skills subfolder if needed
  if (!existsSync(agentSkillsPath)) {
    mkdirSync(agentSkillsPath, { recursive: true });
  }

  // Create symlinks for each skill
  for (const skill of skills) {
    const linkPath = join(agentSkillsPath, skill.isFolder ? skill.name : `${skill.name}.md`);
    const targetPath = skill.path;

    // Calculate relative path from link location to target
    const relativePath = relative(dirname(linkPath), targetPath);

    // Check if something already exists at link path
    let linkExists = false;
    let isSymlink = false;
    try {
      lstatSync(linkPath);
      linkExists = true;
      isSymlink = lstatSync(linkPath).isSymbolicLink();
    } catch {
      // File doesn't exist, which is fine
    }

    if (linkExists) {
      if (isSymlink) {
        try {
          const existingTarget = readlinkSync(linkPath);
          if (existingTarget === relativePath) {
            skippedCount++;
            continue; // Already correct
          }
          // Wrong target, remove and recreate
          unlinkSync(linkPath);
        } catch {
          // Broken symlink, remove it
          try {
            unlinkSync(linkPath);
          } catch {
            // Ignore
          }
        }
      } else {
        // Not a symlink, remove it
        try {
          const stat = lstatSync(linkPath);
          if (stat.isDirectory()) {
            rmSync(linkPath, { recursive: true, force: true });
          } else {
            unlinkSync(linkPath);
          }
        } catch {
          // Ignore errors
        }
      }
    }

    // Create symlink
    try {
      symlinkSync(relativePath, linkPath);
      syncedCount++;
    } catch (error) {
      console.error(`  ❌ Failed to link ${skill.name}: ${error}`);
    }
  }

  console.log(`  ✓ ${agentFolder}/skills/ → ${skills.length} skills linked`);
  console.log(`\n✅ Synced ${syncedCount} links, ${skippedCount} already up-to-date`);
  console.log(`📌 Skills are now available in ${agentFolder}/skills/`);
}

/**
 * Sync skills to agent-specific folders via symlinks.
 * This allows each IDE/CLI to find skills in their expected location
 * while maintaining a single source of truth in .skills/
 */
async function syncToAgentFolders(agentName?: string): Promise<void> {
  let selectedAgent: string | null;

  if (agentName) {
    // Check if it's a valid agent name
    const normalizedName = agentName.startsWith(".") ? agentName : `.${agentName}`;
    if (!AGENT_FOLDERS.includes(normalizedName)) {
      console.log(`\n❌ Unknown agent: ${agentName}`);
      console.log(`\nAvailable agents:`);
      for (const folder of AGENT_FOLDERS) {
        console.log(`  - ${folder.slice(1)} (${folder})`);
      }
      return;
    }
    selectedAgent = normalizedName;
  } else {
    // Interactive mode
    selectedAgent = await promptAgentSelection();
    if (!selectedAgent) {
      console.log("\n👋 Cancelled");
      return;
    }
  }

  performSync(selectedAgent);
}

/**
 * Show status of agent folder symlinks
 */
function showSyncStatus(): void {
  console.log("\n📊 Agent Folder Sync Status\n");

  for (const folder of AGENT_FOLDERS) {
    const agentPath = join(PROJECT_ROOT, folder);
    const agentSkillsPath = join(agentPath, "skills");

    if (!existsSync(agentPath)) {
      console.log(`  ⚪ ${folder}/ - not created`);
      continue;
    }

    if (!existsSync(agentSkillsPath)) {
      console.log(`  🟡 ${folder}/ - no skills folder`);
      continue;
    }

    try {
      const entries = readdirSync(agentSkillsPath);
      const symlinks = entries.filter((e) => {
        try {
          return lstatSync(join(agentSkillsPath, e)).isSymbolicLink();
        } catch {
          return false;
        }
      });
      console.log(`  🟢 ${folder}/skills/ - ${symlinks.length} symlinks`);
    } catch {
      console.log(`  🔴 ${folder}/skills/ - error reading`);
    }
  }
}

function showHelp(): void {
  console.log(`
📚 Skill Sync Utility

Usage:
  pnpm skills:<command>

Commands:
  list              List all installed skills
  check             Check for available updates
  update            Update all skills
  add <source>      Add a skill (e.g., add /vercel/turborepo turborepo)
  cleanup           Remove agent-specific folders, move to .skills
  
Agent Sync:
  sync2agent <agent>  Sync skills to your IDE/CLI folder
  status              Show sync status for all agent folders
  
Supported Agents:
  ${AGENT_FOLDERS.map((f) => f.slice(1)).join(", ")}

Examples:
  pnpm skills:list
  pnpm skill2agent claude     # Sync to .claude/skills/
  pnpm skill2agent cursor     # Sync to .cursor/skills/
  pnpm skill2agent gemini     # Sync to .gemini/skills/
  pnpm skills:status          # Check sync status
`);
}

// Main
const [, , command, ...args] = process.argv;

async function main() {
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
    case "sync2agent":
      await syncToAgentFolders(args[0]);
      break;
    case "status":
      showSyncStatus();
      break;
    default:
      showHelp();
  }
}

main();
