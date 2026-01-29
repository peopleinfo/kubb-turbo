# SKILL.md — Starter Counter Monorepo (AI Skill Context)

## Purpose

Help contributors rapidly build features in a **pnpm + Turborepo** monorepo with:
- Next.js (App Router)
- Zustand for local state
- shadcn-style UI primitives
- TanStack React Query
- Kubb for OpenAPI → typed client + React Query hooks

## Key paths

- Web app: `apps/web`
- API package (generated): `packages/api/src/gen`
- OpenAPI input: `packages/api/openapi.yaml`
- Kubb config: `kubb.config.ts`

## Golden rules

1. **Do not manually edit** `packages/api/src/gen/*` (generated).
2. For UI, prefer `apps/web/components/ui/*` + `apps/web/lib/utils.ts` (`cn`).
3. For API work:
   - edit `packages/api/openapi.yaml`
   - run `pnpm codegen`
   - use hooks from `@repo/api/gen/hooks`
4. Keep monorepo boundaries clean:
   - app-specific code stays in app
   - reusable code moves to `packages/*`

## Quick checks

- `pnpm lint`
- `pnpm build`
- `pnpm codegen` after OpenAPI changes

## Example imports

```ts
import { useCounterStore } from '@/store/counter'
import { Button } from '@/components/ui/button'
import { useGetHealth } from '@repo/api/gen/hooks'
```
