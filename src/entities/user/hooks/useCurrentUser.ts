import { useQuery, type QueryClient } from '@tanstack/react-query'
import { fetchMe } from '../api/authApi'
import type { User } from '../model/user'

export const ME_QUERY_KEY = ['auth', 'me'] as const

/**
 * 로그인 상태를 바꾼다 (로그인하면 사용자, 로그아웃하면 null).
 * 다른 계정으로 보던 화면 자료는 지운다. 로그인 상태는 지우지 않고 값만 바꿔야
 * 그 값을 보고 있는 화면(로그인 확인)이 바로 다시 그려진다.
 */
export function setSignedIn(queryClient: QueryClient, user: User | null) {
  queryClient.setQueryData(ME_QUERY_KEY, user)
  queryClient.removeQueries({ predicate: (query) => query.queryKey[0] !== ME_QUERY_KEY[0] })
}

/** 로그인 상태. data가 null이면 로그인 전 */
export function useMe() {
  return useQuery({ queryKey: ME_QUERY_KEY, queryFn: fetchMe, staleTime: Infinity, retry: false })
}

/**
 * 로그인한 사용자. 로그인 화면 밖(로그인해야 열리는 화면)에서만 쓴다.
 * isManager: 검토 업무(검토함 처리, 메모, 대시보드)를 쓰는지. 관리자와 담당자 모두 쓴다.
 * isAdmin: 계정 관리를 쓰는지.
 */
export function useCurrentUser(): { user: User; isManager: boolean; isAdmin: boolean } {
  const { data } = useMe()
  if (!data) throw new Error('useCurrentUser는 로그인한 뒤의 화면에서만 쓴다')
  return { user: data, isManager: true, isAdmin: data.role === 'admin' }
}
