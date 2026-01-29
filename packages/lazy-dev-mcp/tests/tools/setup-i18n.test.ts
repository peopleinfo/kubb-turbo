/**
 * Tests for setup-i18n.ts
 */

import * as fs from "node:fs/promises";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { setupI18n } from "../../src/tools/setup-i18n.js";

// Mock dependencies
vi.mock("fs/promises");
vi.mock("../../src/utils/project-info.js", () => ({
  getWebAppPath: vi.fn().mockResolvedValue("/mock/apps/nextjs"),
}));

describe("setupI18n", () => {
  beforeEach(() => {
    vi.mocked(fs.mkdir).mockResolvedValue(undefined);
    vi.mocked(fs.writeFile).mockResolvedValue(undefined);
  });

  afterEach(() => {
    vi.clearAllMocks();
  });

  it("should create locale directories", async () => {
    await setupI18n({
      locales: ["en", "th"],
      defaultLocale: "en",
    });

    expect(fs.mkdir).toHaveBeenCalledWith("/mock/apps/nextjs/lib/i18n", {
      recursive: true,
    });
    expect(fs.mkdir).toHaveBeenCalledWith("/mock/apps/nextjs/locales", {
      recursive: true,
    });
    expect(fs.mkdir).toHaveBeenCalledWith("/mock/apps/nextjs/locales/en", {
      recursive: true,
    });
    expect(fs.mkdir).toHaveBeenCalledWith("/mock/apps/nextjs/locales/th", {
      recursive: true,
    });
  });

  it("should create namespace files for each locale", async () => {
    const result = await setupI18n({
      locales: ["en", "th"],
      defaultLocale: "en",
      namespaces: ["common", "home"],
    });

    // Should create common.json and home.json for each locale
    expect(result.createdFiles).toContainEqual(expect.stringContaining("en/common.json"));
    expect(result.createdFiles).toContainEqual(expect.stringContaining("en/home.json"));
    expect(result.createdFiles).toContainEqual(expect.stringContaining("th/common.json"));
    expect(result.createdFiles).toContainEqual(expect.stringContaining("th/home.json"));
  });

  it("should create i18n config file", async () => {
    await setupI18n({
      locales: ["en", "ja"],
      defaultLocale: "en",
    });

    const writeCalls = vi.mocked(fs.writeFile).mock.calls;
    const configCall = writeCalls.find((c) => c[0]?.toString().includes("config.ts"));

    expect(configCall).toBeDefined();
    const content = configCall?.[1] as string;
    expect(content).toContain('locales: ["en","ja"]');
    expect(content).toContain('defaultLocale: "en"');
  });

  it("should create middleware file", async () => {
    await setupI18n({
      locales: ["en", "th"],
      defaultLocale: "en",
    });

    const writeCalls = vi.mocked(fs.writeFile).mock.calls;
    const middlewareCall = writeCalls.find((c) => c[0]?.toString().includes("middleware.ts"));

    expect(middlewareCall).toBeDefined();
    const content = middlewareCall?.[1] as string;
    expect(content).toContain('const locales = ["en","th"]');
    expect(content).toContain('const defaultLocale = "en"');
  });

  it("should create language switcher component", async () => {
    await setupI18n({
      locales: ["en", "th", "ja"],
      defaultLocale: "en",
    });

    const writeCalls = vi.mocked(fs.writeFile).mock.calls;
    const switcherCall = writeCalls.find((c) => c[0]?.toString().includes("language-switcher"));

    expect(switcherCall).toBeDefined();
    const content = switcherCall?.[1] as string;
    expect(content).toContain("LanguageSwitcher");
    expect(content).toContain("useLocale");
  });

  it("should throw error if defaultLocale not in locales", async () => {
    await expect(
      setupI18n({
        locales: ["en", "th"],
        defaultLocale: "ja",
      }),
    ).rejects.toThrow("defaultLocale must be in locales array");
  });

  it("should return success with instructions", async () => {
    const result = await setupI18n({
      locales: ["en", "th"],
      defaultLocale: "en",
    });

    expect(result.success).toBe(true);
    expect(result.message).toContain("2 locales");
    expect(result.instructions).toContain("pnpm add i18next");
    expect(result.instructions).toContain("I18nProvider");
    expect(result.instructions).toContain("useTranslation");
  });

  it("should use default namespaces if not provided", async () => {
    const result = await setupI18n({
      locales: ["en"],
      defaultLocale: "en",
    });

    expect(result.createdFiles).toContainEqual(expect.stringContaining("common.json"));
    expect(result.createdFiles).toContainEqual(expect.stringContaining("home.json"));
  });

  it("should create client and server i18n files", async () => {
    await setupI18n({
      locales: ["en"],
      defaultLocale: "en",
    });

    const writeCalls = vi.mocked(fs.writeFile).mock.calls;

    const clientCall = writeCalls.find((c) => c[0]?.toString().includes("client.ts"));
    const serverCall = writeCalls.find((c) => c[0]?.toString().includes("server.ts"));

    expect(clientCall).toBeDefined();
    expect(serverCall).toBeDefined();

    const clientContent = clientCall?.[1] as string;
    expect(clientContent).toContain("I18nProvider");
    expect(clientContent).toContain("useLocale");

    const serverContent = serverCall?.[1] as string;
    expect(serverContent).toContain("getTranslation");
  });

  it("should generate correct translations for supported locales", async () => {
    await setupI18n({
      locales: ["en", "th"],
      defaultLocale: "en",
    });

    const writeCalls = vi.mocked(fs.writeFile).mock.calls;

    const enCommon = writeCalls.find((c) => c[0]?.toString().includes("en/common.json"));
    const thCommon = writeCalls.find((c) => c[0]?.toString().includes("th/common.json"));

    expect(enCommon).toBeDefined();
    expect(thCommon).toBeDefined();

    const enContent = JSON.parse(enCommon?.[1] as string);
    const thContent = JSON.parse(thCommon?.[1] as string);

    expect(enContent.welcome).toBe("Welcome");
    expect(thContent.welcome).toBe("ยินดีต้อนรับ");
  });
});
