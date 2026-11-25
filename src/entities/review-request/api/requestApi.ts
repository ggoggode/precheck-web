import { getJson, postJson, putJson } from '@/shared/api/http'
import { env } from '@/shared/config/env'

// 3번(action)의 /reviews. 검토(세션)마다 담당자가 남기는 처리 상태·최종 판정, 요청자, 메모를 저장한다.

/** 담당자가 저장한 처리. 3번이 주는 모양 그대로 */
export interface ProcessDto {
  /** "답변 대기" | "검토 중" | "요청자 확인 중" | "답변 완료" */
  status: string
  final_verdict: string | null
  /** UTC, 시간대 표시가 없을 수 있다 */
  saved_at: string
  saved_by: string | null
}

export interface MemoDto {
  id: number
  author: string
  text: string
  /** "확인 필요" | "승인 근거" | "참고" */
  tag: string
  /** UTC, 시간대 표시가 없을 수 있다 */
  created_at: string
}

/** GET /reviews 한 줄, GET /reviews/{id} */
export interface ReviewRecordDto {
  session_id: string
  requester: string | null
  /** 처리 상태를 저장한 적이 없으면 null (= 답변 대기) */
  process: ProcessDto | null
  memos: MemoDto[]
}

const path = (sessionId: string, tail = '') => `/reviews/${encodeURIComponent(sessionId)}${tail}`

/** 처리 기록이나 메모가 있는 검토 전체 */
export function fetchReviewRecords(signal?: AbortSignal): Promise<ReviewRecordDto[]> {
  return getJson<ReviewRecordDto[]>(env.actionApiUrl, '/reviews', undefined, signal)
}

export function putProcess(sessionId: string, body: { status: string; final_verdict: string | null; saved_by: string | null }): Promise<ReviewRecordDto> {
  return putJson<ReviewRecordDto>(env.actionApiUrl, path(sessionId, '/process'), body)
}

export function putRequester(sessionId: string, requester: string | null): Promise<ReviewRecordDto> {
  return putJson<ReviewRecordDto>(env.actionApiUrl, path(sessionId, '/requester'), { requester })
}

export function postMemo(sessionId: string, body: { author: string; text: string; tag: string }): Promise<MemoDto> {
  return postJson<MemoDto>(env.actionApiUrl, path(sessionId, '/memos'), body)
}
