/**
 * Setup i18next for Next.js app
 */

import { mkdir, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { getWebAppPath } from "../utils/project-info.js";

export interface SetupI18nOptions {
  locales: string[];
  defaultLocale: string;
  namespaces?: string[];
}

export interface SetupI18nResult {
  success: boolean;
  message: string;
  createdFiles: string[];
  instructions: string;
}

export async function setupI18n(options: SetupI18nOptions): Promise<SetupI18nResult> {
  const { locales, defaultLocale, namespaces = ["common", "home"] } = options;

  if (!locales.includes(defaultLocale)) {
    throw new Error("defaultLocale must be in locales array");
  }

  const webPath = await getWebAppPath();
  const createdFiles: string[] = [];

  // Create directories
  const i18nDir = join(webPath, "lib", "i18n");
  const localesDir = join(webPath, "locales");

  await mkdir(i18nDir, { recursive: true });
  await mkdir(localesDir, { recursive: true });

  // Create locale directories and namespace files
  for (const locale of locales) {
    const localeDir = join(localesDir, locale);
    await mkdir(localeDir, { recursive: true });

    for (const ns of namespaces) {
      const nsFile = join(localeDir, `${ns}.json`);
      const content =
        ns === "common"
          ? generateCommonTranslations(locale)
          : generateNamespaceTranslations(ns, locale);

      await writeFile(nsFile, JSON.stringify(content, null, 2));
      createdFiles.push(nsFile);
    }
  }

  // Create i18n config
  const configContent = generateI18nConfig(locales, defaultLocale, namespaces);
  const configPath = join(i18nDir, "config.ts");
  await writeFile(configPath, configContent);
  createdFiles.push(configPath);

  // Create i18n client
  const clientContent = generateI18nClient(namespaces);
  const clientPath = join(i18nDir, "client.ts");
  await writeFile(clientPath, clientContent);
  createdFiles.push(clientPath);

  // Create i18n server
  const serverContent = generateI18nServer(namespaces);
  const serverPath = join(i18nDir, "server.ts");
  await writeFile(serverPath, serverContent);
  createdFiles.push(serverPath);

  // Create useTranslation hook
  const hookContent = generateUseTranslation();
  const hookPath = join(i18nDir, "use-translation.ts");
  await writeFile(hookPath, hookContent);
  createdFiles.push(hookPath);

  // Create index.ts
  const indexContent = `export * from "./config.js";
export * from "./client.js";
export * from "./server.js";
export * from "./use-translation.js";
`;
  const indexPath = join(i18nDir, "index.ts");
  await writeFile(indexPath, indexContent);
  createdFiles.push(indexPath);

  // Create middleware
  const middlewareContent = generateMiddleware(locales, defaultLocale);
  const middlewarePath = join(webPath, "middleware.ts");
  await writeFile(middlewarePath, middlewareContent);
  createdFiles.push(middlewarePath);

  // Create language switcher component
  const switcherDir = join(webPath, "components", "language-switcher");
  await mkdir(switcherDir, { recursive: true });
  const switcherContent = generateLanguageSwitcher(locales);
  const switcherPath = join(switcherDir, "index.tsx");
  await writeFile(switcherPath, switcherContent);
  createdFiles.push(switcherPath);

  const instructions = `
## Next Steps

1. Install dependencies:
   \`\`\`bash
   pnpm add i18next react-i18next i18next-resources-to-backend --filter nextjs
   \`\`\`

2. Update your layout.tsx to wrap with I18nProvider:
   \`\`\`tsx
   import { I18nProvider } from "@/lib/i18n/client";
   
   export default function RootLayout({ children, params }) {
     return (
       <html lang={params.locale}>
         <body>
           <I18nProvider locale={params.locale}>
             {children}
           </I18nProvider>
         </body>
       </html>
     );
   }
   \`\`\`

3. Use translations in components:
   \`\`\`tsx
   "use client";
   import { useTranslation } from "@/lib/i18n/use-translation";
   
   export function MyComponent() {
     const { t } = useTranslation("common");
     return <h1>{t("welcome")}</h1>;
   }
   \`\`\`

4. Use the LanguageSwitcher component:
   \`\`\`tsx
   import { LanguageSwitcher } from "@/components/language-switcher";
   \`\`\`
`;

  return {
    success: true,
    message: `i18next setup complete with ${locales.length} locales and ${namespaces.length} namespaces`,
    createdFiles,
    instructions,
  };
}

function generateCommonTranslations(locale: string): Record<string, string> {
  const translations: Record<string, Record<string, string>> = {
    en: {
      welcome: "Welcome",
      loading: "Loading...",
      error: "An error occurred",
      retry: "Retry",
      save: "Save",
      cancel: "Cancel",
      delete: "Delete",
      edit: "Edit",
      create: "Create",
      search: "Search",
      noResults: "No results found",
      back: "Back",
      next: "Next",
      previous: "Previous",
      submit: "Submit",
      close: "Close",
    },
    th: {
      welcome: "ยินดีต้อนรับ",
      loading: "กำลังโหลด...",
      error: "เกิดข้อผิดพลาด",
      retry: "ลองอีกครั้ง",
      save: "บันทึก",
      cancel: "ยกเลิก",
      delete: "ลบ",
      edit: "แก้ไข",
      create: "สร้าง",
      search: "ค้นหา",
      noResults: "ไม่พบผลลัพธ์",
      back: "กลับ",
      next: "ถัดไป",
      previous: "ก่อนหน้า",
      submit: "ส่ง",
      close: "ปิด",
    },
    ja: {
      welcome: "ようこそ",
      loading: "読み込み中...",
      error: "エラーが発生しました",
      retry: "再試行",
      save: "保存",
      cancel: "キャンセル",
      delete: "削除",
      edit: "編集",
      create: "作成",
      search: "検索",
      noResults: "結果が見つかりません",
      back: "戻る",
      next: "次へ",
      previous: "前へ",
      submit: "送信",
      close: "閉じる",
    },
    zh: {
      welcome: "欢迎",
      loading: "加载中...",
      error: "发生错误",
      retry: "重试",
      save: "保存",
      cancel: "取消",
      delete: "删除",
      edit: "编辑",
      create: "创建",
      search: "搜索",
      noResults: "未找到结果",
      back: "返回",
      next: "下一页",
      previous: "上一页",
      submit: "提交",
      close: "关闭",
    },
  };

  return (
    translations[locale] || {
      welcome: "Welcome",
      loading: "Loading...",
      error: "An error occurred",
      retry: "Retry",
      save: "Save",
      cancel: "Cancel",
      delete: "Delete",
      edit: "Edit",
      create: "Create",
      search: "Search",
      noResults: "No results found",
    }
  );
}

function generateNamespaceTranslations(ns: string, locale: string): Record<string, string> {
  if (ns === "home") {
    const translations: Record<string, Record<string, string>> = {
      en: {
        title: "Home",
        description: "Welcome to our application",
        getStarted: "Get Started",
        learnMore: "Learn More",
      },
      th: {
        title: "หน้าแรก",
        description: "ยินดีต้อนรับสู่แอปพลิเคชันของเรา",
        getStarted: "เริ่มต้นใช้งาน",
        learnMore: "เรียนรู้เพิ่มเติม",
      },
      ja: {
        title: "ホーム",
        description: "アプリケーションへようこそ",
        getStarted: "始める",
        learnMore: "詳細を見る",
      },
      zh: {
        title: "首页",
        description: "欢迎使用我们的应用",
        getStarted: "开始使用",
        learnMore: "了解更多",
      },
    };
    return translations[locale] || translations.en!;
  }

  return {
    title: ns.charAt(0).toUpperCase() + ns.slice(1),
  };
}

function generateI18nConfig(
  locales: string[],
  defaultLocale: string,
  namespaces: string[],
): string {
  return `export const i18nConfig = {
  locales: ${JSON.stringify(locales)} as const,
  defaultLocale: "${defaultLocale}" as const,
  namespaces: ${JSON.stringify(namespaces)} as const,
};

export type Locale = (typeof i18nConfig.locales)[number];
export type Namespace = (typeof i18nConfig.namespaces)[number];

export function getLocaleFromPath(pathname: string): Locale {
  const segments = pathname.split("/");
  const locale = segments[1];
  if (locale && i18nConfig.locales.includes(locale as Locale)) {
    return locale as Locale;
  }
  return i18nConfig.defaultLocale;
}
`;
}

function generateI18nClient(_namespaces: string[]): string {
  return `"use client";

import { createContext, useContext, useEffect, useState } from "react";
import i18next, { type i18n } from "i18next";
import { initReactI18next, I18nextProvider } from "react-i18next";
import resourcesToBackend from "i18next-resources-to-backend";
import { i18nConfig, type Locale } from "./config.js";

const runsOnServerSide = typeof window === "undefined";

function getOptions(locale: Locale) {
  return {
    supportedLngs: i18nConfig.locales,
    fallbackLng: i18nConfig.defaultLocale,
    lng: locale,
    fallbackNS: i18nConfig.namespaces[0],
    defaultNS: i18nConfig.namespaces[0],
    ns: i18nConfig.namespaces,
  };
}

function initI18next(locale: Locale): i18n {
  const i18nInstance = i18next.createInstance();
  i18nInstance
    .use(initReactI18next)
    .use(
      resourcesToBackend(
        (language: string, namespace: string) =>
          import(\`../../locales/\${language}/\${namespace}.json\`)
      )
    )
    .init({
      ...getOptions(locale),
      preload: runsOnServerSide ? i18nConfig.locales : [],
    });
  return i18nInstance;
}

const I18nContext = createContext<{ locale: Locale } | null>(null);

export function useLocale(): Locale {
  const context = useContext(I18nContext);
  if (!context) {
    return i18nConfig.defaultLocale;
  }
  return context.locale;
}

interface I18nProviderProps {
  children: React.ReactNode;
  locale: Locale;
}

export function I18nProvider({ children, locale }: I18nProviderProps) {
  const [i18nInstance] = useState(() => initI18next(locale));

  useEffect(() => {
    if (i18nInstance.language !== locale) {
      i18nInstance.changeLanguage(locale);
    }
  }, [locale, i18nInstance]);

  return (
    <I18nContext.Provider value={{ locale }}>
      <I18nextProvider i18n={i18nInstance}>{children}</I18nextProvider>
    </I18nContext.Provider>
  );
}
`;
}

function generateI18nServer(_namespaces: string[]): string {
  return `import { createInstance, type i18n } from "i18next";
import resourcesToBackend from "i18next-resources-to-backend";
import { initReactI18next } from "react-i18next/initReactI18next";
import { i18nConfig, type Locale, type Namespace } from "./config.js";

async function initI18next(locale: Locale, namespaces: Namespace[]): Promise<i18n> {
  const i18nInstance = createInstance();
  await i18nInstance
    .use(initReactI18next)
    .use(
      resourcesToBackend(
        (language: string, namespace: string) =>
          import(\`../../locales/\${language}/\${namespace}.json\`)
      )
    )
    .init({
      supportedLngs: i18nConfig.locales,
      fallbackLng: i18nConfig.defaultLocale,
      lng: locale,
      fallbackNS: namespaces[0],
      defaultNS: namespaces[0],
      ns: namespaces,
    });
  return i18nInstance;
}

export async function getTranslation(
  locale: Locale,
  ns: Namespace | Namespace[] = "common"
) {
  const namespaces = Array.isArray(ns) ? ns : [ns];
  const i18nextInstance = await initI18next(locale, namespaces as Namespace[]);
  return {
    t: i18nextInstance.getFixedT(locale, namespaces[0]),
    i18n: i18nextInstance,
  };
}
`;
}

function generateUseTranslation(): string {
  return `"use client";

import { useTranslation as useI18nextTranslation } from "react-i18next";
import type { Namespace } from "./config.js";

export function useTranslation(ns: Namespace = "common") {
  const { t, i18n, ready } = useI18nextTranslation(ns);
  return { t, i18n, ready };
}
`;
}

function generateMiddleware(locales: string[], defaultLocale: string): string {
  return `import { NextResponse, type NextRequest } from "next/server";

const locales = ${JSON.stringify(locales)};
const defaultLocale = "${defaultLocale}";

function getLocale(request: NextRequest): string {
  // Check cookie first
  const cookieLocale = request.cookies.get("NEXT_LOCALE")?.value;
  if (cookieLocale && locales.includes(cookieLocale)) {
    return cookieLocale;
  }

  // Check Accept-Language header
  const acceptLanguage = request.headers.get("Accept-Language");
  if (acceptLanguage) {
    const preferredLocale = acceptLanguage
      .split(",")
      .map((lang) => lang.split(";")[0]?.trim().split("-")[0])
      .find((lang) => lang && locales.includes(lang));
    if (preferredLocale) {
      return preferredLocale;
    }
  }

  return defaultLocale;
}

export function middleware(request: NextRequest) {
  const pathname = request.nextUrl.pathname;

  // Skip static files and API routes
  if (
    pathname.startsWith("/_next") ||
    pathname.startsWith("/api") ||
    pathname.includes(".")
  ) {
    return NextResponse.next();
  }

  // Check if pathname has locale
  const pathnameHasLocale = locales.some(
    (locale) => pathname.startsWith(\`/\${locale}/\`) || pathname === \`/\${locale}\`
  );

  if (pathnameHasLocale) {
    return NextResponse.next();
  }

  // Redirect to locale-prefixed path
  const locale = getLocale(request);
  const newUrl = new URL(\`/\${locale}\${pathname}\`, request.url);
  return NextResponse.redirect(newUrl);
}

export const config = {
  matcher: ["/((?!_next|api|.*\\\\..*).*)"],
};
`;
}

function generateLanguageSwitcher(locales: string[]): string {
  const localeNames: Record<string, string> = {
    en: "English",
    th: "ไทย",
    ja: "日本語",
    zh: "中文",
    ko: "한국어",
    es: "Español",
    fr: "Français",
    de: "Deutsch",
    it: "Italiano",
    pt: "Português",
    ru: "Русский",
    ar: "العربية",
    hi: "हिन्दी",
    vi: "Tiếng Việt",
  };

  return `"use client";

import { usePathname, useRouter } from "next/navigation";
import { useLocale } from "@/lib/i18n/client";
import { i18nConfig, type Locale } from "@/lib/i18n/config";

const localeNames: Record<Locale, string> = {
${locales.map((l) => `  "${l}": "${localeNames[l] || l}",`).join("\n")}
};

export function LanguageSwitcher() {
  const locale = useLocale();
  const router = useRouter();
  const pathname = usePathname();

  const handleChange = (newLocale: Locale) => {
    // Remove current locale from pathname
    const segments = pathname.split("/");
    if (i18nConfig.locales.includes(segments[1] as Locale)) {
      segments[1] = newLocale;
    } else {
      segments.splice(1, 0, newLocale);
    }
    const newPath = segments.join("/") || "/";
    
    // Set cookie
    document.cookie = \`NEXT_LOCALE=\${newLocale}; path=/; max-age=31536000\`;
    
    router.push(newPath);
  };

  return (
    <select
      value={locale}
      onChange={(e) => handleChange(e.target.value as Locale)}
      className="rounded-md border border-gray-300 bg-white px-3 py-1.5 text-sm shadow-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
    >
      {i18nConfig.locales.map((loc) => (
        <option key={loc} value={loc}>
          {localeNames[loc]}
        </option>
      ))}
    </select>
  );
}
`;
}
