import { useQuery } from '@tanstack/react-query'
import { fetchHistory, fetchHistoryDetail, fetchIssueStats } from '../api/historyApi'
import { reviewKeys } from '../api/queryKeys'
import { toReviewDetail } from '../model/detail'
import { toHistoryEntry, toIssueStats } from '../model/history'

export function useHistory(limit = 50) {
  return useQuery({
    queryKey: reviewKeys.history(limit),
    queryFn: ({ signal }) => fetchHistory(limit, signal),
    select: (rows) => rows.map(toHistoryEntry),
  })
}

/** 점검 한 건의 전체 내용. id가 null이면 부르지 않는다 */
export function useHistoryDetail(id: number | null) {
  return useQuery({
    queryKey: reviewKeys.historyDetail(id ?? -1),
    queryFn: ({ signal }) => fetchHistoryDetail(id as number, signal),
    select: toReviewDetail,
    enabled: id !== null,
    // 저장된 기록은 바뀌지 않으므로 다시 열 때 새로 부르지 않는다
    staleTime: Infinity,
  })
}

export function useIssueStats() {
  return useQuery({
    queryKey: reviewKeys.issueStats(),
    queryFn: ({ signal }) => fetchIssueStats(signal),
    select: toIssueStats,
  })
}
