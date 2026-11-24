import { getJson } from '@/shared/api/http'
import { env } from '@/shared/config/env'

/** 쟁점 하나의 판정과 이유 */
export interface IssueVerdictDto {
  issue: string
  verdict: string
  reason: string
}

/** GET /history 한 줄. 3번이 주는 모양 그대로 */
export interface LogSummaryDto {
  id: number
  session_id: string
  question: string
  /** "result" 또는 "need_info" */
  response_type: string
  /** need_info면 null */
  verdict: string | null
  issues: string[]
  internal_enabled: boolean
  /** UTC, 시간대 표시 없음 */
  created_at: string
  /** 상대 업체 이름. 아직 답하지 않았으면 null. 예전 3번은 이 필드를 주지 않는다 */
  counterparty_name?: string | null
  /** 재위탁일 때 하위 업체 이름 */
  sub_vendor_name?: string | null
  /** 쟁점별 판정. 예전 3번은 이 필드를 주지 않는다 (그때는 issues만 쓴다) */
  per_issue?: IssueVerdictDto[]
  /** 되물은 기록이면 그때 물은 질문 */
  need_info_question?: string | null
}

/** GET /history/{id}. 목록 한 줄에 점검의 전체 내용이 더해진다 */
export interface LogDetailDto extends LogSummaryDto {
  /** 판정에 쓴 조건. 2번이 질문에서 뽑았거나 담당자에게 물어 채운 값 */
  slots: Record<string, unknown>
  /** 1번의 분류 결과 */
  classification: { issues?: string[]; risk_factors?: string[]; obligations?: string[] }
  /** 사내 조회 원본. 화면에서는 쓰지 않는다 (요약은 per_issue의 internal에 있다) */
  lookups: unknown[]
  /** 그때 3번이 돌려준 응답 전체. 판정이면 result, 되물음이면 need_info 모양 */
  response: {
    type: string
    per_issue?: Array<IssueVerdictDto & { internal?: Record<string, unknown>; evidence_ids?: string[] }>
    actions?: Array<{ step: number; text: string; evidence_ids?: string[] }>
    documents?: { reply?: string | null; vendor_reply?: string | null; policy_revision?: string | null }
    branches?: Array<{ condition: string; verdict: string; note?: string }>
    warnings?: string[]
    missing?: string[]
    question?: string
  }
}

/** GET /stats/issues. 3번이 주는 모양 그대로 */
export interface IssueStatsDto {
  total: number
  need_info: number
  /** 판정 → 건수 */
  overall: Record<string, number>
  /** 쟁점 → 판정 → 건수 */
  by_issue: Record<string, Record<string, number>>
}

export function fetchHistory(limit: number, signal?: AbortSignal): Promise<LogSummaryDto[]> {
  return getJson<LogSummaryDto[]>(env.actionApiUrl, '/history', { limit }, signal)
}

/** 한 세션의 기록. 되묻기를 거치면 여러 줄이다 */
export function fetchSessionHistory(sessionId: string, signal?: AbortSignal): Promise<LogSummaryDto[]> {
  return getJson<LogSummaryDto[]>(env.actionApiUrl, '/history', { session_id: sessionId, limit: 20 }, signal)
}

export function fetchHistoryDetail(id: number, signal?: AbortSignal): Promise<LogDetailDto> {
  return getJson<LogDetailDto>(env.actionApiUrl, `/history/${id}`, undefined, signal)
}

export function fetchIssueStats(signal?: AbortSignal): Promise<IssueStatsDto> {
  return getJson<IssueStatsDto>(env.actionApiUrl, '/stats/issues', undefined, signal)
}
