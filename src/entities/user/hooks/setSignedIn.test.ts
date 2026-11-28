import { QueryClient, QueryObserver } from '@tanstack/react-query'
import { describe, expect, it } from 'vitest'
import type { User } from '../model/user'
import { ME_QUERY_KEY, setSignedIn } from './useCurrentUser'

const KIM: User = { id: 'KK1001', name: '김보안', dept: '개인정보보호팀', role: 'manager' }

describe('setSignedIn', () => {
  it('로그인 상태를 보고 있는 화면에 로그아웃을 알리고, 다른 화면 자료는 지운다', () => {
    const client = new QueryClient()
    client.setQueryData(ME_QUERY_KEY, KIM)
    client.setQueryData(['history', 'list'], ['기록'])
    const seen: unknown[] = []
    const observer = new QueryObserver(client, { queryKey: ME_QUERY_KEY, enabled: false })
    const unsubscribe = observer.subscribe((result) => seen.push(result.data))

    setSignedIn(client, null)

    expect(seen.at(-1)).toBeNull()
    expect(client.getQueryData(['history', 'list'])).toBeUndefined()
    unsubscribe()
  })

  it('로그인하면 그 사용자로 바뀐다', () => {
    const client = new QueryClient()
    client.setQueryData(ME_QUERY_KEY, null)
    setSignedIn(client, KIM)
    expect(client.getQueryData(ME_QUERY_KEY)).toEqual(KIM)
  })
})
