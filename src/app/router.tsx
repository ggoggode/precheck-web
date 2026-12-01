import { useEffect } from 'react'
import { createRootRoute, createRoute, createRouter, Outlet, useRouter } from '@tanstack/react-router'
import { useMe } from '@/entities/user'
import { AccountsPage } from '@/pages/accounts'
import { DashboardPage } from '@/pages/dashboard'
import { HistoryPage } from '@/pages/history'
import { InternalStatusPage } from '@/pages/internal-status'
import { LawAdminPage } from '@/pages/law-admin'
import { LoginPage } from '@/pages/login'
import { PrecheckPage } from '@/pages/precheck'
import { RegulationUpdatesPage } from '@/pages/regulation-updates'
import { ReviewDetailPage } from '@/pages/review-detail'
import { safeRedirect } from '@/shared/lib/redirect'
import { AuthGate } from './AuthGate'

// 이 파일은 경로를 선언하고 화면을 연결하는 일만 한다.
// 주소의 값(파라미터, 쿼리스트링)이 필요해지면 여기서 검증해 props로 넘긴다. 화면 컴포넌트는 라우터를 모른다.

const rootRoute = createRootRoute({ component: Outlet })

const loginRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/login',
  validateSearch: (search: Record<string, unknown>): { redirect?: string } =>
    typeof search.redirect === 'string' && search.redirect ? { redirect: search.redirect } : {},
  component: function LoginRoute() {
    const { redirect } = loginRoute.useSearch()
    const router = useRouter()
    const me = useMe()
    const signedIn = Boolean(me.data)
    // 로그인했으면(방금 했거나 이미 해 둔 경우) 돌아갈 곳으로 한 번 보낸다
    useEffect(() => {
      if (signedIn) router.history.replace(safeRedirect(redirect))
    }, [signedIn, redirect, router])
    if (signedIn) return null
    return <LoginPage />
  },
})

// 로그인해야 열리는 화면들. 로그인 확인(AuthGate)이 사이드바 레이아웃을 그린다
const appRoute = createRoute({
  getParentRoute: () => rootRoute,
  id: 'app',
  component: AuthGate,
})

const precheckRoute = createRoute({
  getParentRoute: () => appRoute,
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
  getParentRoute: () => appRoute,
  path: '/history',
  component: HistoryPage,
})

const reviewDetailRoute = createRoute({
  getParentRoute: () => appRoute,
  path: '/history/$sessionId',
  component: function ReviewDetailRoute() {
    const { sessionId } = reviewDetailRoute.useParams()
    return <ReviewDetailPage sessionId={sessionId} />
  },
})

const updatesRoute = createRoute({
  getParentRoute: () => appRoute,
  path: '/updates',
  component: RegulationUpdatesPage,
})

const dashboardRoute = createRoute({
  getParentRoute: () => appRoute,
  path: '/dashboard',
  component: DashboardPage,
})

const internalStatusRoute = createRoute({
  getParentRoute: () => appRoute,
  path: '/internal',
  component: InternalStatusPage,
})

// 관리자 전용. 담당자가 주소로 직접 들어오면 화면이 안내 문구를 보여주고, API도 403으로 막는다
const accountsRoute = createRoute({
  getParentRoute: () => appRoute,
  path: '/admin/accounts',
  component: AccountsPage,
})

// 관리자 전용. 담당자가 주소로 직접 들어오면 화면이 안내 문구를 보여주고, API도 403으로 막는다
const lawAdminRoute = createRoute({
  getParentRoute: () => appRoute,
  path: '/admin/laws',
  component: LawAdminPage,
})

const routeTree = rootRoute.addChildren([
  loginRoute,
  appRoute.addChildren([precheckRoute, historyRoute, reviewDetailRoute, updatesRoute, dashboardRoute, internalStatusRoute, accountsRoute, lawAdminRoute]),
])

export const router = createRouter({ routeTree, scrollRestoration: true })

// 링크의 to 값과 파라미터를 타입으로 검사하게 한다
declare module '@tanstack/react-router' {
  interface Register {
    router: typeof router
  }
}
