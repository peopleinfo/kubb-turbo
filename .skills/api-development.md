---
name: API Development
description: tsoa controllers, types, and OpenAPI code generation workflow
---

# API Development Skill

## Overview

This skill covers creating and modifying API endpoints using **tsoa controllers** and TypeScript types. The OpenAPI spec is auto-generated from your code.

## Key Files

- **Controllers**: `packages/api/src/controllers/*.controller.ts` (YOU EDIT)
- **Types**: `packages/api/src/types.ts` (YOU EDIT)
- **OpenAPI Spec**: `packages/api/openapi.yaml` (GENERATED - never edit!)
- **Generated Code**: `packages/api/src/gen/`

## Code Generation Flow

```text
TypeScript Controllers + Types (YOU EDIT)
            ↓
      pnpm tsoa:spec
            ↓
    openapi.yaml (GENERATED)
            ↓
      pnpm codegen (Kubb)
            ↓
   React Query hooks (GENERATED)
```

**Single command:** `pnpm codegen` does everything!

## Workflow

### 1. Define Types

Edit `packages/api/src/types.ts`:

```typescript
/**
 * User Types
 * JSDoc comments become OpenAPI descriptions
 */

export interface UserResponse {
  /** Unique user ID */
  id: string;
  /** User's email address */
  email: string;
  /** User's display name */
  name: string;
  /** ISO timestamp of creation */
  createdAt: string;
}

export interface CreateUserRequest {
  /** User's email (must be unique) */
  email: string;
  /** User's display name */
  name: string;
}

export interface UpdateUserRequest {
  /** New display name */
  name?: string;
}
```

### 2. Create Controller

Create `packages/api/src/controllers/user.controller.ts`:

```typescript
import {
  Body,
  Controller,
  Get,
  Post,
  Put,
  Delete,
  Route,
  Tags,
  Path,
} from "tsoa";
import type {
  UserResponse,
  CreateUserRequest,
  UpdateUserRequest,
} from "../types";

@Route("v1/users")
@Tags("Users")
export class UserController extends Controller {
  /**
   * Get all users
   * @summary List users
   */
  @Get()
  public async getUsers(): Promise<UserResponse[]> {
    // Implementation
    return [];
  }

  /**
   * Get a user by ID
   * @summary Get user
   */
  @Get("{id}")
  public async getUser(@Path() id: string): Promise<UserResponse> {
    // Implementation
    return { id, email: "", name: "", createdAt: "" };
  }

  /**
   * Create a new user
   * @summary Create user
   */
  @Post()
  public async createUser(
    @Body() body: CreateUserRequest,
  ): Promise<UserResponse> {
    // Implementation
    return { id: "", email: body.email, name: body.name, createdAt: "" };
  }

  /**
   * Update a user
   * @summary Update user
   */
  @Put("{id}")
  public async updateUser(
    @Path() id: string,
    @Body() body: UpdateUserRequest,
  ): Promise<UserResponse> {
    // Implementation
    return { id, email: "", name: body.name ?? "", createdAt: "" };
  }

  /**
   * Delete a user
   * @summary Delete user
   */
  @Delete("{id}")
  public async deleteUser(@Path() id: string): Promise<void> {
    // Implementation
  }
}
```

### 3. Generate Code

```bash
pnpm codegen
```

This:

1. Runs `tsoa:spec` → generates `openapi.yaml`
2. Runs `kubb` → generates types, clients, and hooks

### 4. Use in Frontend

```typescript
import {
  useGetUsers, // Query hook
  useCreateUser, // Mutation hook
  getUsersQueryKey, // For cache invalidation
} from "@repo/api";
```

## tsoa Decorators Reference

### Route & Tags

```typescript
@Route("v1/resource") // Base path
@Tags("ResourceName") // OpenAPI tag for grouping
export class ResourceController extends Controller {}
```

### HTTP Methods

```typescript
@Get()                    // GET /v1/resource
@Get("{id}")              // GET /v1/resource/:id
@Post()                   // POST /v1/resource
@Put("{id}")              // PUT /v1/resource/:id
@Delete("{id}")           // DELETE /v1/resource/:id
@Patch("{id}")            // PATCH /v1/resource/:id
```

### Parameters

```typescript
// Path parameters
@Get("{id}")
async getItem(@Path() id: string) { }

// Query parameters
@Get()
async getItems(
  @Query() page?: number,
  @Query() limit?: number
) { }

// Request body
@Post()
async createItem(@Body() body: CreateItemRequest) { }

// Headers
@Get()
async getItem(@Header("x-api-key") apiKey: string) { }
```

### Response Types

```typescript
// Return type becomes response schema
async getItems(): Promise<ItemResponse[]> { }

// Optional body with ?
async createItem(@Body() body?: CreateItemRequest) { }
```

## Existing Example: Counter Controller

See `packages/api/src/controllers/counter.controller.ts`:

```typescript
@Route("v1/counter")
@Tags("Counter")
export class CounterController extends Controller {
  @Get()
  public async getCounter(): Promise<CounterResponse> {}

  @Post("increment")
  public async incrementCounter(
    @Body() body?: CounterDeltaRequest,
  ): Promise<CounterResponse> {}

  @Post("reset")
  public async resetCounter(
    @Body() body?: CounterResetRequest,
  ): Promise<CounterResponse> {}
}
```

## Naming Conventions

| Type        | Convention           | Example                                |
| ----------- | -------------------- | -------------------------------------- |
| Controllers | PascalCase + suffix  | `UserController`, `OrderController`    |
| Routes      | kebab-case           | `v1/user-profiles`, `v1/orders`        |
| Types       | PascalCase           | `UserResponse`, `CreateUserRequest`    |
| Methods     | camelCase, verb+noun | `getUser`, `createOrder`, `deleteItem` |

## Validation After Changes

```bash
# Generate OpenAPI + hooks
pnpm codegen

# Verify types
pnpm check-types

# Ensure builds pass
pnpm build
```

## Tips

1. **Never edit `openapi.yaml`** - it's generated from controllers
2. **Use JSDoc comments** - they become OpenAPI descriptions
3. **Define types in `types.ts`** - single source of truth
4. **Run `pnpm codegen` after any API change**
5. **Use `@Body() body?` for optional request bodies**
6. **Return `Promise<void>` for DELETE operations**
