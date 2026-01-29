"use client";

import { useMemo, useCallback, useEffect } from "react";
import { useQueryClient } from "@tanstack/react-query";

import {
  useGetHealth,
  useGetCounter,
  useIncrementCounter,
  useDecrementCounter,
  useResetCounter,
  useSetCounter,
  getCounterQueryKey,
} from "@repo/api";

import { Button } from "@/components/ui/button";
import { useCounterStore, useCounterConfig } from "@/store/counter";

export function CounterCard() {
  const queryClient = useQueryClient();

  // Local Zustand store
  const count = useCounterStore((s) => s.count);
  const localInc = useCounterStore((s) => s.inc);
  const localDec = useCounterStore((s) => s.dec);
  const localReset = useCounterStore((s) => s.reset);
  const syncFromApi = useCounterStore((s) => s.syncFromApi);
  const config = useCounterConfig();

  // API base URL
  const baseURL = useMemo(() => process.env.NEXT_PUBLIC_API_BASE_URL, []);
  const apiEnabled = Boolean(baseURL);

  // API Queries & Mutations
  const health = useGetHealth({
    query: { enabled: apiEnabled },
    client: { baseURL },
  });

  const counterQuery = useGetCounter({
    query: { enabled: apiEnabled },
    client: { baseURL },
  });

  const incrementMutation = useIncrementCounter({
    client: { baseURL },
    mutation: {
      onSuccess: (data) => {
        syncFromApi(data.count, data.updatedAt);
        queryClient.invalidateQueries({ queryKey: getCounterQueryKey() });
      },
    },
  });

  const decrementMutation = useDecrementCounter({
    client: { baseURL },
    mutation: {
      onSuccess: (data) => {
        syncFromApi(data.count, data.updatedAt);
        queryClient.invalidateQueries({ queryKey: getCounterQueryKey() });
      },
    },
  });

  const resetMutation = useResetCounter({
    client: { baseURL },
    mutation: {
      onSuccess: (data) => {
        syncFromApi(data.count, data.updatedAt);
        queryClient.invalidateQueries({ queryKey: getCounterQueryKey() });
      },
    },
  });

  const setMutation = useSetCounter({
    client: { baseURL },
    mutation: {
      onSuccess: (data) => {
        syncFromApi(data.count, data.updatedAt);
        queryClient.invalidateQueries({ queryKey: getCounterQueryKey() });
      },
    },
  });

  // Sync from API on initial load
  useEffect(() => {
    if (counterQuery.data) {
      syncFromApi(counterQuery.data.count, counterQuery.data.updatedAt);
    }
  }, [counterQuery.data, syncFromApi]);

  // Actions - use API when available, fall back to local
  const handleIncrement = useCallback(() => {
    if (apiEnabled) {
      incrementMutation.mutate({ data: { amount: config.step } });
    } else {
      localInc();
    }
  }, [apiEnabled, incrementMutation, config.step, localInc]);

  const handleDecrement = useCallback(() => {
    if (apiEnabled) {
      decrementMutation.mutate({ data: { amount: config.step } });
    } else {
      localDec();
    }
  }, [apiEnabled, decrementMutation, config.step, localDec]);

  const handleReset = useCallback(() => {
    if (apiEnabled) {
      resetMutation.mutate({ data: { initialValue: 0 } });
    } else {
      localReset();
    }
  }, [apiEnabled, resetMutation, localReset]);

  // Display value (prefer API when connected)
  const displayCount =
    apiEnabled && counterQuery.data ? counterQuery.data.count : count;

  // Loading state
  const isLoading =
    incrementMutation.isPending ||
    decrementMutation.isPending ||
    resetMutation.isPending ||
    setMutation.isPending;

  return (
    <div className="w-full max-w-md rounded-xl border border-zinc-200 p-6 shadow-sm">
      <div className="space-y-1">
        <h1 className="text-xl font-semibold">Counter</h1>
        <p className="text-sm text-zinc-600">
          {apiEnabled
            ? "Connected to API with local state sync."
            : "Local Zustand state (set NEXT_PUBLIC_API_BASE_URL for API sync)."}
        </p>
      </div>

      <div className="mt-6 flex items-center justify-between">
        <div
          className={`text-5xl font-bold tabular-nums ${isLoading ? "opacity-50" : ""}`}
        >
          {displayCount}
        </div>
        <div className="flex gap-2">
          <Button
            variant="secondary"
            onClick={handleDecrement}
            disabled={
              isLoading ||
              (config.minValue !== undefined && displayCount <= config.minValue)
            }
          >
            -{config.step}
          </Button>
          <Button
            onClick={handleIncrement}
            disabled={
              isLoading ||
              (config.maxValue !== undefined && displayCount >= config.maxValue)
            }
          >
            +{config.step}
          </Button>
        </div>
      </div>

      <div className="mt-4 flex gap-2">
        <Button variant="outline" onClick={handleReset} disabled={isLoading}>
          Reset
        </Button>
      </div>

      {/* Config Display */}
      <div className="mt-4 rounded-lg bg-zinc-50 p-3 text-xs">
        <div className="font-medium text-zinc-700">Config</div>
        <div className="mt-1 grid grid-cols-2 gap-1 text-zinc-600">
          <span>Step: {config.step}</span>
          <span>Min: {config.minValue ?? "–"}</span>
          <span>Max: {config.maxValue ?? "–"}</span>
          <span>Persist: {config.persist ? "✓" : "✗"}</span>
        </div>
      </div>

      {/* API Status */}
      <div className="mt-4 rounded-lg bg-zinc-50 p-3 text-sm">
        <div className="font-medium">API Status</div>
        {!apiEnabled ? (
          <div className="text-zinc-600 text-xs mt-1">
            Set{" "}
            <code className="font-mono bg-zinc-200 px-1 rounded">
              NEXT_PUBLIC_API_BASE_URL
            </code>{" "}
            to enable.
          </div>
        ) : health.isLoading ? (
          <div className="text-zinc-600">Loading…</div>
        ) : health.isError ? (
          <div className="text-red-700 text-xs">
            Health check failed: {String(health.error)}
          </div>
        ) : (
          <div className="text-green-700 text-xs">
            ✓ Connected – status: {health.data?.status}
          </div>
        )}
      </div>
    </div>
  );
}
