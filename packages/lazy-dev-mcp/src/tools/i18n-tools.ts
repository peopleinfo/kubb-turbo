/**
 * i18n scanning and translation tools
 * Scan apps for translation keys and auto-translate missing translations
 */

import { mkdir, readdir, readFile, stat, writeFile } from "node:fs/promises";
import { basename, extname, join, relative } from "node:path";
import { getProjectInfo } from "../utils/project-info.js";

export interface ScanI18nOptions {
  /** Specific app to scan (e.g., 'nextjs', 'docs'). If not provided, scans all apps */
  app?: string;
  /** Specific namespace to scan. If not provided, scans all namespaces */
  namespace?: string;
  /** Include detailed file locations for each key */
  includeLocations?: boolean;
}

export interface TranslationLocation {
  file: string;
  line: number;
  context: string;
}

export interface ScanI18nResult {
  success: boolean;
  message: string;
  app: string;
  /** All keys found in code */
  usedKeys: {
    key: string;
    namespace: string;
    locations?: TranslationLocation[];
  }[];
  /** Keys defined in locale files */
  definedKeys: {
    key: string;
    namespace: string;
    locales: string[];
  }[];
  /** Keys used in code but missing from locale files */
  missingKeys: {
    key: string;
    namespace: string;
    missingInLocales: string[];
    locations?: TranslationLocation[];
  }[];
  /** Keys defined but not used in code */
  unusedKeys: {
    key: string;
    namespace: string;
    definedInLocales: string[];
  }[];
  /** Summary statistics */
  summary: {
    totalUsed: number;
    totalDefined: number;
    totalMissing: number;
    totalUnused: number;
    coveragePercent: number;
  };
}

export interface TranslateMissingOptions {
  /** App to translate for */
  app?: string;
  /** Source locale to translate from (default: 'en') */
  sourceLocale?: string;
  /** Target locales to translate to. If not provided, translates to all configured locales */
  targetLocales?: string[];
  /** Only translate specific namespace */
  namespace?: string;
  /** Only translate specific keys */
  keys?: string[];
  /** Dry run - show what would be translated without making changes */
  dryRun?: boolean;
}

export interface TranslateMissingResult {
  success: boolean;
  message: string;
  translations: {
    key: string;
    namespace: string;
    locale: string;
    originalText: string;
    translatedText: string;
  }[];
  updatedFiles: string[];
  dryRun: boolean;
}

/**
 * Scan an app for translation keys and compare with locale files
 */
export async function scanI18n(options: ScanI18nOptions = {}): Promise<ScanI18nResult> {
  const { app, namespace, includeLocations = true } = options;

  const projectInfo = await getProjectInfo();
  const targetApp = app || "nextjs";

  // Verify app exists
  if (!projectInfo.apps.includes(targetApp)) {
    throw new Error(`App "${targetApp}" not found. Available apps: ${projectInfo.apps.join(", ")}`);
  }

  const appPath = join(projectInfo.root, "apps", targetApp);
  const localesPath = join(appPath, "locales");

  // 1. Scan code files for translation keys
  const usedKeys = await scanCodeForTranslationKeys(appPath, includeLocations);

  // 2. Load defined keys from locale files
  const definedKeys = await loadDefinedKeys(localesPath);

  // 3. Filter by namespace if specified
  const filteredUsed = namespace ? usedKeys.filter((k) => k.namespace === namespace) : usedKeys;
  const filteredDefined = namespace
    ? definedKeys.filter((k) => k.namespace === namespace)
    : definedKeys;

  // 4. Find missing keys (used but not defined)
  const missingKeys = findMissingKeys(filteredUsed, filteredDefined);

  // 5. Find unused keys (defined but not used)
  const unusedKeys = findUnusedKeys(filteredUsed, filteredDefined);

  // 6. Calculate statistics
  const totalUsed = filteredUsed.length;
  const totalDefined = filteredDefined.length;
  const totalMissing = missingKeys.length;
  const totalUnused = unusedKeys.length;
  const coveragePercent =
    totalUsed > 0 ? Math.round(((totalUsed - totalMissing) / totalUsed) * 100) : 100;

  return {
    success: true,
    message: `Scanned ${targetApp}: ${totalUsed} keys used, ${totalMissing} missing, ${totalUnused} unused`,
    app: targetApp,
    usedKeys: filteredUsed,
    definedKeys: filteredDefined,
    missingKeys,
    unusedKeys,
    summary: {
      totalUsed,
      totalDefined,
      totalMissing,
      totalUnused,
      coveragePercent,
    },
  };
}

/**
 * Translate missing keys from source locale to target locales
 */
export async function translateMissing(
  options: TranslateMissingOptions = {},
): Promise<TranslateMissingResult> {
  const { app, sourceLocale = "en", targetLocales, namespace, keys, dryRun = false } = options;

  const projectInfo = await getProjectInfo();
  const targetApp = app || "nextjs";
  const appPath = join(projectInfo.root, "apps", targetApp);
  const localesPath = join(appPath, "locales");

  // Get available locales
  let availableLocales: string[] = [];
  try {
    availableLocales = await readdir(localesPath);
  } catch {
    throw new Error(`No locales directory found at ${localesPath}. Set up i18n first.`);
  }

  if (!availableLocales.includes(sourceLocale)) {
    throw new Error(
      `Source locale "${sourceLocale}" not found. Available: ${availableLocales.join(", ")}`,
    );
  }

  // Determine target locales
  const locales = targetLocales || availableLocales.filter((l) => l !== sourceLocale);

  // Load source translations
  const sourceTranslations = await loadLocaleTranslations(localesPath, sourceLocale);

  const translations: TranslateMissingResult["translations"] = [];
  const updatedFiles: string[] = [];

  // Process each target locale
  for (const locale of locales) {
    if (locale === sourceLocale) continue;

    const localeDir = join(localesPath, locale);
    const targetTranslations = await loadLocaleTranslations(localesPath, locale);

    // Get namespaces to process
    const namespacesToProcess = namespace ? [namespace] : Object.keys(sourceTranslations);

    for (const ns of namespacesToProcess) {
      const sourceNs = sourceTranslations[ns] || {};
      const targetNs = targetTranslations[ns] || {};

      // Get keys to translate
      const keysToTranslate = keys || Object.keys(sourceNs);
      let hasChanges = false;

      for (const key of keysToTranslate) {
        const sourceText = sourceNs[key];
        if (!sourceText) continue;

        // Skip if already translated
        if (targetNs[key]) continue;

        // Try to find translation
        const translatedText = translateText(key, sourceText, locale);

        translations.push({
          key,
          namespace: ns,
          locale,
          originalText: sourceText,
          translatedText,
        });

        if (!dryRun) {
          targetNs[key] = translatedText;
          hasChanges = true;
        }
      }

      // Write updated translations
      if (hasChanges && !dryRun) {
        const nsFile = join(localeDir, `${ns}.json`);
        await writeFile(nsFile, `${JSON.stringify(targetNs, null, 2)}\n`);
        if (!updatedFiles.includes(nsFile)) {
          updatedFiles.push(nsFile);
        }
      }
    }
  }

  return {
    success: true,
    message: dryRun
      ? `[DRY RUN] Would translate ${translations.length} keys`
      : `Translated ${translations.length} keys to ${updatedFiles.length} files`,
    translations,
    updatedFiles,
    dryRun,
  };
}

/**
 * Add missing keys to locale files with placeholder values
 */
export async function addMissingKeys(
  options: ScanI18nOptions & { defaultValue?: string },
): Promise<{ success: boolean; message: string; addedKeys: number; updatedFiles: string[] }> {
  const scanResult = await scanI18n(options);

  if (scanResult.missingKeys.length === 0) {
    return {
      success: true,
      message: "No missing keys to add",
      addedKeys: 0,
      updatedFiles: [],
    };
  }

  const projectInfo = await getProjectInfo();
  const targetApp = options.app || "nextjs";
  const appPath = join(projectInfo.root, "apps", targetApp);
  const localesPath = join(appPath, "locales");

  const availableLocales = await readdir(localesPath);
  const updatedFiles: string[] = [];
  let addedKeys = 0;

  for (const locale of availableLocales) {
    const localeDir = join(localesPath, locale);

    // Group missing keys by namespace
    const keysByNamespace: Record<string, string[]> = {};
    for (const missing of scanResult.missingKeys) {
      if (!missing.missingInLocales.includes(locale) && !missing.missingInLocales.includes("all"))
        continue;

      if (!keysByNamespace[missing.namespace]) {
        keysByNamespace[missing.namespace] = [];
      }
      keysByNamespace[missing.namespace].push(missing.key);
    }

    // Update each namespace file
    for (const [ns, nsKeys] of Object.entries(keysByNamespace)) {
      const nsFile = join(localeDir, `${ns}.json`);
      let translations: Record<string, string> = {};

      try {
        const content = await readFile(nsFile, "utf-8");
        translations = JSON.parse(content);
      } catch {
        // File doesn't exist, will create
      }

      for (const key of nsKeys) {
        if (!translations[key]) {
          // Use translation map or create placeholder
          const translated = translateText(key, key, locale);
          translations[key] = translated;
          addedKeys++;
        }
      }

      // Sort keys alphabetically
      const sorted = Object.fromEntries(
        Object.entries(translations).sort(([a], [b]) => a.localeCompare(b)),
      );

      await mkdir(localeDir, { recursive: true });
      await writeFile(nsFile, `${JSON.stringify(sorted, null, 2)}\n`);
      if (!updatedFiles.includes(nsFile)) {
        updatedFiles.push(nsFile);
      }
    }
  }

  return {
    success: true,
    message: `Added ${addedKeys} keys to ${updatedFiles.length} files`,
    addedKeys,
    updatedFiles,
  };
}

// Helper functions

async function scanCodeForTranslationKeys(
  appPath: string,
  includeLocations: boolean,
): Promise<ScanI18nResult["usedKeys"]> {
  const results: ScanI18nResult["usedKeys"] = [];
  const keyMap = new Map<string, { namespace: string; locations: TranslationLocation[] }>();

  async function processFile(filePath: string): Promise<void> {
    try {
      const content = await readFile(filePath, "utf-8");
      const lines = content.split("\n");

      // Detect namespace from useTranslation call
      let fileNamespace = "common";
      const nsMatch = content.match(/useTranslation\s*\(\s*["'`]([^"'`]+)["'`]\s*\)/);
      if (nsMatch) {
        fileNamespace = nsMatch[1] ?? "common";
      }

      lines.forEach((line, index) => {
        // Match t("key") patterns
        const tCalls = line.matchAll(/\bt\s*\(\s*["'`]([^"'`]+)["'`]\s*[,)]/g);
        for (const match of tCalls) {
          const fullKey = match[1];
          if (!fullKey) continue;

          // Check for namespace:key format
          let ns = fileNamespace;
          let key = fullKey;

          if (fullKey.includes(":")) {
            const parts = fullKey.split(":");
            ns = parts[0] ?? fileNamespace;
            key = parts.slice(1).join(":");
          }

          const mapKey = `${ns}:${key}`;
          const existing = keyMap.get(mapKey);

          const location: TranslationLocation = {
            file: relative(appPath, filePath),
            line: index + 1,
            context: line.trim().slice(0, 100),
          };

          if (existing) {
            if (includeLocations) {
              existing.locations.push(location);
            }
          } else {
            keyMap.set(mapKey, {
              namespace: ns,
              locations: includeLocations ? [location] : [],
            });
          }
        }
      });
    } catch {
      // Skip files that can't be read
    }
  }

  async function walkDir(dir: string): Promise<void> {
    try {
      const entries = await readdir(dir, { withFileTypes: true });

      for (const entry of entries) {
        const fullPath = join(dir, entry.name);

        // Skip node_modules, .next, locales
        if (entry.name === "node_modules" || entry.name === ".next" || entry.name === "locales") {
          continue;
        }

        if (entry.isDirectory()) {
          await walkDir(fullPath);
        } else if (entry.isFile()) {
          const ext = extname(entry.name);
          if ([".ts", ".tsx", ".js", ".jsx"].includes(ext)) {
            await processFile(fullPath);
          }
        }
      }
    } catch {
      // Skip directories that can't be read
    }
  }

  await walkDir(appPath);

  // Convert map to array
  for (const [mapKey, value] of keyMap.entries()) {
    const key = mapKey.split(":").slice(1).join(":");
    results.push({
      key,
      namespace: value.namespace,
      locations: value.locations.length > 0 ? value.locations : undefined,
    });
  }

  return results;
}

async function loadDefinedKeys(localesPath: string): Promise<ScanI18nResult["definedKeys"]> {
  const results: ScanI18nResult["definedKeys"] = [];
  const keyMap = new Map<string, { namespace: string; locales: string[] }>();

  try {
    const locales = await readdir(localesPath);

    for (const locale of locales) {
      const localePath = join(localesPath, locale);
      const localeStat = await stat(localePath);

      if (!localeStat.isDirectory()) continue;

      const namespaceFiles = await readdir(localePath);

      for (const nsFile of namespaceFiles) {
        if (!nsFile.endsWith(".json")) continue;

        const ns = basename(nsFile, ".json");
        const filePath = join(localePath, nsFile);

        try {
          const content = await readFile(filePath, "utf-8");
          const translations = JSON.parse(content) as Record<string, string>;

          for (const key of Object.keys(translations)) {
            const mapKey = `${ns}:${key}`;
            const existing = keyMap.get(mapKey);

            if (existing) {
              existing.locales.push(locale);
            } else {
              keyMap.set(mapKey, { namespace: ns, locales: [locale] });
            }
          }
        } catch {
          // Skip invalid JSON
        }
      }
    }
  } catch {
    // No locales directory
  }

  // Convert map to array
  for (const [mapKey, value] of keyMap.entries()) {
    const key = mapKey.split(":").slice(1).join(":");
    results.push({
      key,
      namespace: value.namespace,
      locales: value.locales,
    });
  }

  return results;
}

async function loadLocaleTranslations(
  localesPath: string,
  locale: string,
): Promise<Record<string, Record<string, string>>> {
  const result: Record<string, Record<string, string>> = {};
  const localePath = join(localesPath, locale);

  try {
    const files = await readdir(localePath);

    for (const file of files) {
      if (!file.endsWith(".json")) continue;

      const ns = basename(file, ".json");
      const filePath = join(localePath, file);

      try {
        const content = await readFile(filePath, "utf-8");
        result[ns] = JSON.parse(content);
      } catch {
        result[ns] = {};
      }
    }
  } catch {
    // Locale directory doesn't exist
  }

  return result;
}

function findMissingKeys(
  usedKeys: ScanI18nResult["usedKeys"],
  definedKeys: ScanI18nResult["definedKeys"],
): ScanI18nResult["missingKeys"] {
  const definedMap = new Map<string, string[]>();

  for (const defined of definedKeys) {
    definedMap.set(`${defined.namespace}:${defined.key}`, defined.locales);
  }

  const missing: ScanI18nResult["missingKeys"] = [];

  for (const used of usedKeys) {
    const mapKey = `${used.namespace}:${used.key}`;
    const definedLocales = definedMap.get(mapKey);

    if (!definedLocales) {
      // Key not defined in any locale
      missing.push({
        key: used.key,
        namespace: used.namespace,
        missingInLocales: ["all"],
        locations: used.locations,
      });
    }
  }

  return missing;
}

function findUnusedKeys(
  usedKeys: ScanI18nResult["usedKeys"],
  definedKeys: ScanI18nResult["definedKeys"],
): ScanI18nResult["unusedKeys"] {
  const usedSet = new Set<string>();

  for (const used of usedKeys) {
    usedSet.add(`${used.namespace}:${used.key}`);
  }

  const unused: ScanI18nResult["unusedKeys"] = [];

  for (const defined of definedKeys) {
    const mapKey = `${defined.namespace}:${defined.key}`;
    if (!usedSet.has(mapKey)) {
      unused.push({
        key: defined.key,
        namespace: defined.namespace,
        definedInLocales: defined.locales,
      });
    }
  }

  return unused;
}

function translateText(_key: string, sourceText: string, targetLocale: string): string {
  // Return placeholder - AI agent will do the actual translation
  return `[${targetLocale.toUpperCase()}] ${sourceText}`;
}
