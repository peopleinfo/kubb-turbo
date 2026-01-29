/**
 * Counter Controller
 * TypeScript decorators + types = auto-generated OpenAPI
 */

import { Body, Controller, Get, Post, Put, Route, Tags } from "tsoa";
import Conf from "conf";
import type {
  CounterResponse,
  CounterConfig,
  CounterDeltaRequest,
  CounterResetRequest,
  CounterSetRequest,
} from "../types";

// Persistent storage
const store = new Conf<{
  counter: CounterResponse;
  config: CounterConfig;
}>({
  projectName: "starter-counter-turbo",
  defaults: {
    counter: {
      count: 0,
      updatedAt: new Date().toISOString(),
    },
    config: {
      step: 1,
    },
  },
});

// Helper to update counter with constraints
function updateCounter(newCount: number): CounterResponse {
  const config = store.get("config");

  let count = newCount;
  if (config.minValue !== undefined && count < config.minValue) {
    count = config.minValue;
  }
  if (config.maxValue !== undefined && count > config.maxValue) {
    count = config.maxValue;
  }

  const state: CounterResponse = {
    count,
    updatedAt: new Date().toISOString(),
  };

  store.set("counter", state);
  return state;
}

@Route("v1/counter")
@Tags("Counter")
export class CounterController extends Controller {
  /**
   * Get the current counter value
   * @summary Get counter
   */
  @Get()
  public async getCounter(): Promise<CounterResponse> {
    return store.get("counter");
  }

  /**
   * Increment the counter by a specified amount
   * @summary Increment counter
   */
  @Post("increment")
  public async incrementCounter(
    @Body() body?: CounterDeltaRequest,
  ): Promise<CounterResponse> {
    const config = store.get("config");
    const amount = body?.amount ?? config.step;
    const current = store.get("counter");
    return updateCounter(current.count + amount);
  }

  /**
   * Decrement the counter by a specified amount
   * @summary Decrement counter
   */
  @Post("decrement")
  public async decrementCounter(
    @Body() body?: CounterDeltaRequest,
  ): Promise<CounterResponse> {
    const config = store.get("config");
    const amount = body?.amount ?? config.step;
    const current = store.get("counter");
    return updateCounter(current.count - amount);
  }

  /**
   * Reset counter to initial value
   * @summary Reset counter
   */
  @Post("reset")
  public async resetCounter(
    @Body() body?: CounterResetRequest,
  ): Promise<CounterResponse> {
    const initialValue = body?.initialValue ?? 0;
    return updateCounter(initialValue);
  }

  /**
   * Set counter to specific value
   * @summary Set counter
   */
  @Post("set")
  public async setCounter(
    @Body() body: CounterSetRequest,
  ): Promise<CounterResponse> {
    return updateCounter(body.value);
  }

  /**
   * Get counter configuration
   * @summary Get config
   */
  @Get("config")
  public async getConfig(): Promise<CounterConfig> {
    return store.get("config");
  }

  /**
   * Update counter configuration
   * @summary Update config
   */
  @Put("config")
  public async updateConfig(
    @Body() body: Partial<CounterConfig>,
  ): Promise<CounterConfig> {
    const currentConfig = store.get("config");
    const newConfig: CounterConfig = {
      ...currentConfig,
      ...body,
    };
    store.set("config", newConfig);
    return newConfig;
  }
}

// Export store for external use
export { store };
