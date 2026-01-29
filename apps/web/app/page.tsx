import { CounterCard } from './counter-card'

export default function Page() {
  return (
    <main className="min-h-screen bg-white p-6 text-zinc-900">
      <div className="mx-auto flex max-w-5xl flex-col items-center justify-center gap-6 pt-24">
        <CounterCard />
        <p className="text-xs text-zinc-500">
          Monorepo starter: pnpm + Turborepo + Next + Zustand + shadcn/ui + React Query +
          Kubb.
        </p>
      </div>
    </main>
  )
}
