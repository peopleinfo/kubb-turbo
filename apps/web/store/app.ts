import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";

type ThemeMode = "light" | "dark" | "system";

type AppState = {
  /** Current theme mode */
  themeMode: ThemeMode;
  /** Resolved dark mode state (accounts for system preference when mode is 'system') */
  isDarkMode: boolean;

  // Actions
  setThemeMode: (mode: ThemeMode) => void;
  toggleDarkMode: () => void;
};

/**
 * Get system dark mode preference
 */
function getSystemDarkMode(): boolean {
  if (typeof window === "undefined") return false;
  return window.matchMedia("(prefers-color-scheme: dark)").matches;
}

/**
 * Resolve if dark mode should be active based on theme mode
 */
function resolveDarkMode(mode: ThemeMode): boolean {
  if (mode === "system") {
    return getSystemDarkMode();
  }
  return mode === "dark";
}

/**
 * Apply dark mode to document
 */
function applyDarkMode(isDark: boolean): void {
  if (typeof document === "undefined") return;

  if (isDark) {
    document.documentElement.classList.add("dark");
  } else {
    document.documentElement.classList.remove("dark");
  }
}

/**
 * App store with Zustand
 *
 * Features:
 * - Dark mode state management with persistence
 * - Support for light, dark, and system theme modes
 * - Automatic system preference detection
 *
 * @example
 * ```tsx
 * import { useAppStore } from '@/store/app'
 *
 * function ThemeToggle() {
 *   const { isDarkMode, toggleDarkMode, themeMode, setThemeMode } = useAppStore()
 *   return (
 *     <div>
 *       <button onClick={toggleDarkMode}>
 *         {isDarkMode ? '🌙' : '☀️'}
 *       </button>
 *       <select value={themeMode} onChange={(e) => setThemeMode(e.target.value as ThemeMode)}>
 *         <option value="light">Light</option>
 *         <option value="dark">Dark</option>
 *         <option value="system">System</option>
 *       </select>
 *     </div>
 *   )
 * }
 * ```
 */
export const useAppStore = create<AppState>()(
  persist(
    (set, get) => ({
      themeMode: "system",
      isDarkMode: getSystemDarkMode(),

      setThemeMode: (mode: ThemeMode) => {
        const isDark = resolveDarkMode(mode);
        applyDarkMode(isDark);
        set({ themeMode: mode, isDarkMode: isDark });
      },

      toggleDarkMode: () => {
        const currentMode = get().themeMode;
        // If in system mode, switch to explicit light/dark based on current state
        // Otherwise just toggle between light and dark
        const newMode: ThemeMode =
          currentMode === "system"
            ? get().isDarkMode
              ? "light"
              : "dark"
            : currentMode === "dark"
              ? "light"
              : "dark";

        const isDark = resolveDarkMode(newMode);
        applyDarkMode(isDark);
        set({ themeMode: newMode, isDarkMode: isDark });
      },
    }),
    {
      name: "app-storage",
      storage: createJSONStorage(() => localStorage),
      partialize: (state) => ({
        themeMode: state.themeMode,
      }),
      onRehydrateStorage: () => (state) => {
        // Apply dark mode on rehydration
        if (state) {
          const isDark = resolveDarkMode(state.themeMode);
          applyDarkMode(isDark);
          state.isDarkMode = isDark;
        }
      },
    },
  ),
);

/**
 * Hook to get dark mode state
 */
export const useDarkMode = () => useAppStore((s) => s.isDarkMode);

/**
 * Hook to get theme mode
 */
export const useThemeMode = () => useAppStore((s) => s.themeMode);

/**
 * Initialize app store - call this on app mount to set up system preference listener
 */
export function initializeAppStore(): () => void {
  const { themeMode, setThemeMode } = useAppStore.getState();

  // Apply initial dark mode
  const isDark = resolveDarkMode(themeMode);
  applyDarkMode(isDark);
  useAppStore.setState({ isDarkMode: isDark });

  // Listen for system preference changes
  if (typeof window !== "undefined") {
    const mediaQuery = window.matchMedia("(prefers-color-scheme: dark)");
    const handler = () => {
      const currentMode = useAppStore.getState().themeMode;
      if (currentMode === "system") {
        const isDark = getSystemDarkMode();
        applyDarkMode(isDark);
        useAppStore.setState({ isDarkMode: isDark });
      }
    };

    mediaQuery.addEventListener("change", handler);
    return () => mediaQuery.removeEventListener("change", handler);
  }

  return () => {};
}
