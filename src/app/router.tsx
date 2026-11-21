import { createRootRoute, createRoute, createRouter } from '@tanstack/react-router'
import { HistoryPage } from '@/pages/history'
import { InternalStatusPage } from '@/pages/internal-status'
import { PrecheckPage } from '@/pages/precheck'
import { RootLayout } from './RootLayout'

// 이 파일은 경로를 선언하고 화면을 연결하는 일만 한다.
// 주소의 값(파라미터, 쿼리스트링)이 필요해지면 여기서 검증해 props로 넘긴다. 화면 컴포넌트는 라우터를 모른다.

const rootRoute = createRootRoute({ component: RootLayout })

const precheckRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/',
  component: PrecheckPage,
})

const historyRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/history',
  component: HistoryPage,
})

const internalStatusRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/internal',
  component: InternalStatusPage,
})

const routeTree = rootRoute.addChildren([precheckRoute, historyRoute, internalStatusRoute])

export const router = createRouter({ routeTree })

// 링크의 to 값과 파라미터를 타입으로 검사하게 한다
declare module '@tanstack/react-router' {
  interface Register {
    router: typeof router
  }
}
