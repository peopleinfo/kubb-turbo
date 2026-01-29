---
name: API Development
description: OpenAPI spec editing, endpoint design, and Kubb code generation workflow
---

# API Development Skill

## Overview

This skill covers creating and modifying API endpoints using OpenAPI specifications and generating TypeScript code with Kubb.

## Key Files

- **OpenAPI Spec**: `packages/api/openapi.yaml`
- **Kubb Config**: `kubb.config.ts`
- **Generated Code**: `packages/api/src/gen/`

## Workflow

### 1. Design the Endpoint

Before coding, plan your endpoint:

```yaml
# Template for new endpoint
/v1/{resource}:
  get:
    operationId: get{Resource}
    summary: Get {resource} data
    responses:
      "200":
        description: Success
        content:
          application/json:
            schema:
              $ref: "#/components/schemas/{Resource}Response"
```

### 2. Add to OpenAPI Spec

Edit `packages/api/openapi.yaml`:

```yaml
paths:
  /v1/your-endpoint:
    get:
      operationId: getYourEndpoint # camelCase, unique
      summary: Brief description
      parameters:
        - name: id
          in: path
          required: true
          schema:
            type: string
      responses:
        "200":
          description: OK
          content:
            application/json:
              schema:
                $ref: "#/components/schemas/YourResponse"

components:
  schemas:
    YourResponse:
      type: object
      properties:
        id:
          type: string
        name:
          type: string
      required:
        - id
        - name
```

### 3. Generate Code

```bash
pnpm codegen
```

This generates:

- **Types**: `packages/api/src/gen/types/`
- **Clients**: `packages/api/src/gen/clients/`
- **Hooks**: `packages/api/src/gen/hooks/`

### 4. Use in Frontend

```typescript
import {
  useGetYourEndpoint, // Query hook
  useCreateYourEndpoint, // Mutation hook
  getYourEndpointQueryKey, // For cache invalidation
} from "@repo/api";
```

## Operation Types

### GET (Query)

```yaml
get:
  operationId: getCounter
  responses:
    "200":
      content:
        application/json:
          schema:
            $ref: "#/components/schemas/CounterResponse"
```

**Generated hook**: `useGetCounter()` (TanStack Query)

### POST (Mutation)

```yaml
post:
  operationId: incrementCounter
  requestBody:
    required: true
    content:
      application/json:
        schema:
          $ref: "#/components/schemas/CounterDeltaRequest"
  responses:
    "200":
      content:
        application/json:
          schema:
            $ref: "#/components/schemas/CounterResponse"
```

**Generated hook**: `useIncrementCounter()` (mutation)

## Schema Patterns

### Request/Response Pair

```yaml
components:
  schemas:
    # Request
    CreateUserRequest:
      type: object
      properties:
        email:
          type: string
          format: email
        name:
          type: string
      required:
        - email
        - name

    # Response
    UserResponse:
      type: object
      properties:
        id:
          type: string
          format: uuid
        email:
          type: string
        name:
          type: string
        createdAt:
          type: string
          format: date-time
      required:
        - id
        - email
        - name
        - createdAt
```

### Pagination

```yaml
PaginatedResponse:
  type: object
  properties:
    items:
      type: array
      items:
        $ref: "#/components/schemas/Item"
    total:
      type: integer
    page:
      type: integer
    pageSize:
      type: integer
  required:
    - items
    - total
    - page
    - pageSize
```

## Naming Conventions

| Type        | Convention           | Example                          |
| ----------- | -------------------- | -------------------------------- |
| operationId | camelCase, verb+noun | `getCounter`, `createUser`       |
| Schemas     | PascalCase           | `CounterResponse`, `UserRequest` |
| Paths       | kebab-case           | `/v1/user-profiles`              |

## Validation

After making changes:

```bash
# Generate code
pnpm codegen

# Verify types
pnpm check-types

# Ensure builds pass
pnpm build
```

## Tips

1. **Always add `required` arrays** for response schemas
2. **Use `$ref` for reusable schemas** instead of inline definitions
3. **operationId must be unique** across the entire spec
4. **Run codegen immediately** after spec changes
5. **Never edit generated files** in `src/gen/`
