import { RouterProvider } from '@tanstack/react-router'
import { TooltipProvider } from '@/shared/ui/tooltip'
import { QueryProvider } from './providers/QueryProvider'
import { router } from './router'

export function App() {
  return (
    <QueryProvider>
      <TooltipProvider delayDuration={100}>
        <RouterProvider router={router} />
      </TooltipProvider>
    </QueryProvider>
  )
}
