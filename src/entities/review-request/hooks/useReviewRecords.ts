import { recordStore } from '../api/requestStorage'
import type { ReviewRecord } from '../model/request'

/** 세션 id → 기록 */
export function useReviewRecords(): Record<string, ReviewRecord> {
  return recordStore.use()
}

export function useReviewRecord(sessionId: string): ReviewRecord | null {
  return recordStore.use()[sessionId] ?? null
}
