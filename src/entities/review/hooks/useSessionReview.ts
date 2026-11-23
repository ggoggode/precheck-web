import { useQueries, useQuery, useQueryClient } from '@tanstack/react-query'
import { fetchHistoryDetail, fetchSessionHistory } from '../api/historyApi'
import { readDemoReview } from '../api/demoReviewStorage'
import { reviewKeys } from '../api/queryKeys'
import { toReviewDetail } from '../model/detail'

const DEMO_PREFIX = 'demo_'

/**
 * 세션 하나의 점검 내용. 되묻기를 거쳐 기록이 여러 줄이면 가장 나중 것을 쓴다.
 * 기록이 없으면 data가 null이다. 데모 세션이면 이 브라우저에 남긴 데모 기록을 쓴다.
 */
export function useSessionReview(sessionId: string) {
  return useQuery({
    queryKey: reviewKeys.session(sessionId),
    queryFn: async ({ signal }) => {
      if (sessionId.startsWith(DEMO_PREFIX)) return readDemoReview(sessionId)
      const rows = await fetchSessionHistory(sessionId, signal)
      if (rows.length === 0) return null
      const latest = rows.reduce((a, b) => (b.id > a.id ? b : a))
      return fetchHistoryDetail(latest.id, signal)
    },
    select: (dto) => (dto ? toReviewDetail(dto) : null),
  })
}

/** 여러 기록의 상세를 한꺼번에. 규정 업데이트에서 어떤 검토가 어떤 문서를 인용했는지 볼 때 쓴다 */
export function useHistoryDetails(ids: number[]) {
  return useQueries({
    queries: ids.map((id) => ({
      queryKey: reviewKeys.historyDetail(id),
      queryFn: ({ signal }: { signal: AbortSignal }) => fetchHistoryDetail(id, signal),
      select: toReviewDetail,
      staleTime: Infinity,
    })),
  })
}

/** 새 점검이 끝난 뒤 이력과 통계를 다시 받게 한다 */
export function useRefreshReviews() {
  const client = useQueryClient()
  return () => client.invalidateQueries({ queryKey: reviewKeys.all })
}
