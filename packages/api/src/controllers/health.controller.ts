/**
 * Health Controller
 * TypeScript decorators define the OpenAPI spec
 */

import { Controller, Get, Route, Tags } from "tsoa";
import type { HealthResponse } from "../types";

@Route("v1/health")
@Tags("Health")
export class HealthController extends Controller {
  /**
   * Health check endpoint
   * @summary Health check
   */
  @Get()
  public async getHealth(): Promise<HealthResponse> {
    return { status: "ok" };
  }
}
