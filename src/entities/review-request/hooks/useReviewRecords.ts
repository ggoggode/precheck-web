import { useMemo } from 'react'
import { useQuery } from '@tanstack/react-query'
import { reviewRequestKeys } from '../api/queryKeys'
import { fetchReviewRecords } from '../api/requestApi'
import { recordStore } from '../api/requestStorage'
import { mergeRecords, toServerRecord, type ReviewRecord, type ServerRecord } from '../model/request'

const NO_SERVER_RECORDS: Record<string, ServerRecord> = {}

/** 3번에 저장된 처리 기록 전체 (세션 id → 기록). 처리 상태·메모·요청자를 저장하면 다시 받는다 */
export function useServerRecords() {
  return useQuery({
    queryKey: reviewRequestKeys.records(),
    queryFn: ({ signal }) => fetchReviewRecords(signal),
    select: (rows): Record<string, ServerRecord> => Object.fromEntries(rows.map((row) => [row.session_id, toServerRecord(row)])),
  })
}

/**
 * 세션 id → 기록. 3번의 처리 기록과 이 브라우저의 기록을 합친 것이다.
 * 3번에서 아직 받지 못했거나 닿지 못하면 처리 상태는 답변 대기로 보인다.
 */
export function useReviewRecords(): Record<string, ReviewRecord> {
  const local = recordStore.use()
  const server = useServerRecords().data ?? NO_SERVER_RECORDS
  return useMemo(() => mergeRecords(local, server), [local, server])
}

export function useReviewRecord(sessionId: string): ReviewRecord | null {
  return useReviewRecords()[sessionId] ?? null
}

/** 3번에서 처리 기록을 받지 못했는지. 받지 못하면 저장된 처리 상태·메모가 보이지 않는다 */
export function useReviewRecordsError(): { failed: boolean; retry: () => void } {
  const query = useServerRecords()
  return { failed: query.isError, retry: () => void query.refetch() }
}
