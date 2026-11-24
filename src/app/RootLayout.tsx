import { Outlet } from '@tanstack/react-router'
import { AppSidebar } from '@/widgets/app-sidebar'

export function RootLayout() {
  return (
    <div className="flex min-h-svh bg-background text-foreground">
      <AppSidebar />
      <main className="min-w-0 flex-1">
        <div className="mx-auto max-w-5xl px-8 py-8">
          <Outlet />
        </div>
      </main>
    </div>
  )
}
