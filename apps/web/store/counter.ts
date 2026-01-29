import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";

type CounterState = {
  /** Current counter value */
  count: number;
  /** Timestamp of last update */
  updatedAt: string | null;

  // Actions
  inc: () => void;
  dec: () => void;
  reset: () => void;
  set: (value: number) => void;
  syncFromApi: (count: number, updatedAt: string) => void;
};

type CounterConfig = {
  /** Step value for increment/decrement */
  step: number;
  /** Minimum allowed value */
  minValue?: number;
  /** Maximum allowed value */
  maxValue?: number;
  /** Whether to persist state to localStorage */
  persist: boolean;
};

// Default configuration
const defaultConfig: CounterConfig = {
  step: 1,
  minValue: undefined,
  maxValue: undefined,
  persist: true,
};

/**
 * Counter configuration store
 * Manages step size and constraints
 */
export const useCounterConfigStore = create<
  CounterConfig & {
    setStep: (step: number) => void;
    setMinValue: (value: number | undefined) => void;
    setMaxValue: (value: number | undefined) => void;
    setPersist: (persist: boolean) => void;
  }
>()((set) => ({
  ...defaultConfig,

  setStep: (step: number) => set({ step }),
  setMinValue: (value: number | undefined) => set({ minValue: value }),
  setMaxValue: (value: number | undefined) => set({ maxValue: value }),
  setPersist: (persistValue: boolean) => set({ persist: persistValue }),
}));

/**
 * Counter store with Zustand
 *
 * Features:
 * - Local state management with persistence
 * - Sync capability with API
 * - Configurable step, min/max values
 *
 * @example
 * ```tsx
 * import { useCounterStore, useCounterConfig } from '@/store/counter'
 *
 * function Counter() {
 *   const count = useCounterStore((s) => s.count)
 *   const inc = useCounterStore((s) => s.inc)
 *   const config = useCounterConfig()
 *
 *   return (
 *     <div>
 *       <span>{count}</span>
 *       <button onClick={inc}>+{config.step}</button>
 *     </div>
 *   )
 * }
 * ```
 */
export const useCounterStore = create<CounterState>()(
  persist(
    (set, get) => ({
      count: 0,
      updatedAt: null,

      inc: () => {
        const { count } = get();
        const config = useCounterConfigStore.getState();
        const newCount = count + config.step;

        // Check max value constraint
        if (config.maxValue !== undefined && newCount > config.maxValue) {
          return;
        }

        set({
          count: newCount,
          updatedAt: new Date().toISOString(),
        });
      },

      dec: () => {
        const { count } = get();
        const config = useCounterConfigStore.getState();
        const newCount = count - config.step;

        // Check min value constraint
        if (config.minValue !== undefined && newCount < config.minValue) {
          return;
        }

        set({
          count: newCount,
          updatedAt: new Date().toISOString(),
        });
      },

      reset: () => {
        set({
          count: 0,
          updatedAt: new Date().toISOString(),
        });
      },

      set: (value: number) => {
        const config = useCounterConfigStore.getState();

        // Clamp value to min/max constraints
        let clampedValue = value;
        if (config.minValue !== undefined) {
          clampedValue = Math.max(clampedValue, config.minValue);
        }
        if (config.maxValue !== undefined) {
          clampedValue = Math.min(clampedValue, config.maxValue);
        }

        set({
          count: clampedValue,
          updatedAt: new Date().toISOString(),
        });
      },

      syncFromApi: (count: number, updatedAt: string) => {
        set({ count, updatedAt });
      },
    }),
    {
      name: "counter-storage",
      storage: createJSONStorage(() => localStorage),
      partialize: (state) => ({
        count: state.count,
        updatedAt: state.updatedAt,
      }),
    },
  ),
);

/**
 * Hook to get counter configuration
 */
export const useCounterConfig = (): CounterConfig => {
  const step = useCounterConfigStore((s) => s.step);
  const minValue = useCounterConfigStore((s) => s.minValue);
  const maxValue = useCounterConfigStore((s) => s.maxValue);
  const persistState = useCounterConfigStore((s) => s.persist);

  return {
    step,
    minValue,
    maxValue,
    persist: persistState,
  };
};
