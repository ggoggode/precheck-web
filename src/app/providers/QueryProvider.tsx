import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { useState, type ReactNode } from 'react'

export function QueryProvider({ children }: { children: ReactNode }) {
  // 컴포넌트가 다시 그려져도 같은 클라이언트를 쓰도록 state에 둔다
  const [client] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: {
            // 점검 한 번에 10초 가까이 걸린다. 창을 다시 볼 때마다 자동으로 다시 부르지 않는다
            refetchOnWindowFocus: false,
            retry: 1,
          },
        },
      }),
  )
  return <QueryClientProvider client={client}>{children}</QueryClientProvider>
}
