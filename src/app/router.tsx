import { createRootRoute, createRoute, createRouter } from '@tanstack/react-router'
import { DashboardPage } from '@/pages/dashboard'
import { HistoryPage } from '@/pages/history'
import { InternalStatusPage } from '@/pages/internal-status'
import { PrecheckPage } from '@/pages/precheck'
import { RegulationUpdatesPage } from '@/pages/regulation-updates'
import { ReviewDetailPage } from '@/pages/review-detail'
import { RootLayout } from './RootLayout'

// 이 파일은 경로를 선언하고 화면을 연결하는 일만 한다.
// 주소의 값(파라미터, 쿼리스트링)이 필요해지면 여기서 검증해 props로 넘긴다. 화면 컴포넌트는 라우터를 모른다.

const rootRoute = createRootRoute({ component: RootLayout })

const precheckRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/',
  // ?resume=세션id 면 멈춘 검토를 이어서 한다. ?draft=글 이면 입력칸에 그 글을 넣고 시작한다 (추가 질의응답에서 다시 검토할 때)
  validateSearch: (search: Record<string, unknown>): { resume?: string; draft?: string } => ({
    ...(typeof search.resume === 'string' && search.resume ? { resume: search.resume } : {}),
    ...(typeof search.draft === 'string' && search.draft ? { draft: search.draft } : {}),
  }),
  component: function PrecheckRoute() {
    const { resume, draft } = precheckRoute.useSearch()
    // 이어서 할 검토나 넣을 글이 바뀌면 화면 상태를 처음부터 다시 만든다
    return <PrecheckPage key={resume ?? draft ?? 'new'} resumeId={resume} initialDraft={draft} />
  },
})

const historyRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/history',
  component: HistoryPage,
})

const reviewDetailRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/history/$sessionId',
  component: function ReviewDetailRoute() {
    const { sessionId } = reviewDetailRoute.useParams()
    return <ReviewDetailPage sessionId={sessionId} />
  },
})

const updatesRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/updates',
  component: RegulationUpdatesPage,
})

const dashboardRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/dashboard',
  component: DashboardPage,
})

const internalStatusRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/internal',
  component: InternalStatusPage,
})

const routeTree = rootRoute.addChildren([precheckRoute, historyRoute, reviewDetailRoute, updatesRoute, dashboardRoute, internalStatusRoute])

export const router = createRouter({ routeTree, scrollRestoration: true })

// 링크의 to 값과 파라미터를 타입으로 검사하게 한다
declare module '@tanstack/react-router' {
  interface Register {
    router: typeof router
  }
}
