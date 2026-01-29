/**
 * Counter Types
 * These TypeScript types are the source of truth for OpenAPI generation
 */

export interface CounterResponse {
  /** Current counter value */
  count: number;
  /** ISO timestamp of last update */
  updatedAt: string;
}

export interface CounterConfig {
  /** Minimum allowed value */
  minValue?: number;
  /** Maximum allowed value */
  maxValue?: number;
  /** Default step for increment/decrement */
  step: number;
}

export interface CounterDeltaRequest {
  /** Amount to change (default: step from config) */
  amount?: number;
}

export interface CounterResetRequest {
  /** Value to reset to (default: 0) */
  initialValue?: number;
}

export interface CounterSetRequest {
  /** Value to set */
  value: number;
}

export interface HealthResponse {
  status: "ok";
}
