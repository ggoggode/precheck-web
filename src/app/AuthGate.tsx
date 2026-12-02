import { useEffect } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { useRouter } from '@tanstack/react-router'
import { ME_QUERY_KEY, useMe } from '@/entities/user'
import { AUTH_EXPIRED_EVENT } from '@/shared/api/http'
import { setLocalStoreScope } from '@/shared/lib/local-store'
import { LoadError } from '@/shared/ui/load-error'
import { Spinner } from '@/shared/ui/spinner'
import { RootLayout } from './RootLayout'

/** 로그인해야 열리는 화면의 바깥. 로그인 전이면 로그인 화면으로 보낸다 */
export function AuthGate() {
  const me = useMe()
  const queryClient = useQueryClient()
  const router = useRouter()
  const signedOut = me.isSuccess && !me.data

  // 쓰는 도중 로그인이 끝나면(서버가 401) 로그인 상태를 비워 로그인 화면으로 보낸다
  useEffect(() => {
    const onExpired = () => queryClient.setQueryData(ME_QUERY_KEY, null)
    window.addEventListener(AUTH_EXPIRED_EVENT, onExpired)
    return () => window.removeEventListener(AUTH_EXPIRED_EVENT, onExpired)
  }, [queryClient])

  // 로그인 전이 되는 순간 한 번만 보낸다. 지금 보던 주소를 돌아올 곳으로 넘긴다
  useEffect(() => {
    if (!signedOut) return
    const { pathname, search } = window.location
    router.history.replace(`/login?redirect=${encodeURIComponent(pathname + search)}`)
  }, [signedOut, router])

  if (me.isError) {
    return (
      <div className="mx-auto max-w-md pt-[20vh]">
        <LoadError what="로그인 정보" onRetry={() => void me.refetch()} />
      </div>
    )
  }
  if (me.isPending) {
    return (
      <div className="flex min-h-svh items-center justify-center gap-2 text-sm text-muted-foreground">
        <Spinner />
        로그인 정보를 확인하고 있어요
      </div>
    )
  }
  if (!me.data) return null
  // 이 브라우저에 두는 기록(고친 회신문, 이어서 할 검토 등)을 계정별로 나눈다. 안쪽 화면이 읽기 전에 정해야 해서 여기서 부른다 (같은 값이면 아무 일도 하지 않는다)
  setLocalStoreScope(me.data.id)
  return <RootLayout />
}
