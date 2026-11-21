import { Outlet } from '@tanstack/react-router'
import { AppHeader } from '@/widgets/app-header'

export function RootLayout() {
  return (
    <div className="min-h-svh bg-background text-foreground">
      <AppHeader />
      <main className="mx-auto max-w-5xl px-6 py-8">
        <Outlet />
      </main>
    </div>
  )
}
