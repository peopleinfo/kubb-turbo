import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";

/**
 * Counter configuration options
 */
export type CounterConfig = {
  /** Minimum allowed counter value */
  minValue?: number;
  /** Maximum allowed counter value */
  maxValue?: number;
  /** Default step size for increment/decrement */
  step: number;
  /** Whether to persist state to localStorage */
  persist: boolean;
  /** API base URL for syncing (optional) */
  apiBaseUrl?: string;
};

type CounterState = {
  count: number;
  config: CounterConfig;
  updatedAt: string | null;
  isLoading: boolean;
  error: string | null;

  // Actions
  inc: (amount?: number) => void;
  dec: (amount?: number) => void;
  reset: (initialValue?: number) => void;
  set: (value: number) => void;
  updateConfig: (config: Partial<CounterConfig>) => void;
  setLoading: (loading: boolean) => void;
  setError: (error: string | null) => void;
  syncFromApi: (count: number, updatedAt: string) => void;
};

const DEFAULT_CONFIG: CounterConfig = {
  step: 1,
  persist: true,
  minValue: undefined,
  maxValue: undefined,
  apiBaseUrl: undefined,
};

/**
 * Clamp value between min and max if defined
 */
function clampValue(value: number, config: CounterConfig): number {
  let result = value;
  if (config.minValue !== undefined && result < config.minValue) {
    result = config.minValue;
  }
  if (config.maxValue !== undefined && result > config.maxValue) {
    result = config.maxValue;
  }
  return result;
}

/**
 * Counter store with Zustand
 *
 * Features:
 * - Local state management with optional persistence
 * - Configurable min/max values and step size
 * - API sync support (when apiBaseUrl is configured)
 * - Loading and error states for async operations
 *
 * @example
 * ```tsx
 * import { useCounterStore } from '@/store/counter'
 *
 * function Counter() {
 *   const { count, inc, dec } = useCounterStore()
 *   return (
 *     <div>
 *       <span>{count}</span>
 *       <button onClick={() => inc()}>+</button>
 *       <button onClick={() => dec()}>-</button>
 *     </div>
 *   )
 * }
 * ```
 */
export const useCounterStore = create<CounterState>()(
  persist(
    (set, get) => ({
      count: 0,
      config: DEFAULT_CONFIG,
      updatedAt: null,
      isLoading: false,
      error: null,

      inc: (amount?: number) =>
        set((s) => {
          const step = amount ?? s.config.step;
          const newValue = clampValue(s.count + step, s.config);
          return {
            count: newValue,
            updatedAt: new Date().toISOString(),
            error: null,
          };
        }),

      dec: (amount?: number) =>
        set((s) => {
          const step = amount ?? s.config.step;
          const newValue = clampValue(s.count - step, s.config);
          return {
            count: newValue,
            updatedAt: new Date().toISOString(),
            error: null,
          };
        }),

      reset: (initialValue?: number) =>
        set((s) => {
          const newValue = clampValue(initialValue ?? 0, s.config);
          return {
            count: newValue,
            updatedAt: new Date().toISOString(),
            error: null,
          };
        }),

      set: (value: number) =>
        set((s) => {
          const newValue = clampValue(value, s.config);
          return {
            count: newValue,
            updatedAt: new Date().toISOString(),
            error: null,
          };
        }),

      updateConfig: (config: Partial<CounterConfig>) =>
        set((s) => {
          const newConfig = { ...s.config, ...config };
          // Re-clamp current value if min/max changed
          const newCount = clampValue(s.count, newConfig);
          return {
            config: newConfig,
            count: newCount,
          };
        }),

      setLoading: (loading: boolean) => set({ isLoading: loading }),

      setError: (error: string | null) => set({ error, isLoading: false }),

      syncFromApi: (count: number, updatedAt: string) =>
        set((s) => ({
          count: clampValue(count, s.config),
          updatedAt,
          isLoading: false,
          error: null,
        })),
    }),
    {
      name: "counter-storage",
      storage: createJSONStorage(() => localStorage),
      partialize: (state) =>
        state.config.persist
          ? {
              count: state.count,
              config: state.config,
              updatedAt: state.updatedAt,
            }
          : {},
    },
  ),
);

/**
 * Hook to get counter configuration
 */
export const useCounterConfig = () => useCounterStore((s) => s.config);

/**
 * Hook to get counter state (count + metadata)
 */
export const useCounterState = () =>
  useCounterStore((s) => ({
    count: s.count,
    updatedAt: s.updatedAt,
    isLoading: s.isLoading,
    error: s.error,
  }));

/**
 * Hook to get counter actions only
 */
export const useCounterActions = () =>
  useCounterStore((s) => ({
    inc: s.inc,
    dec: s.dec,
    reset: s.reset,
    set: s.set,
    updateConfig: s.updateConfig,
  }));
