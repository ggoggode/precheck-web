import { postJson } from '@/shared/api/http'
import { env } from '@/shared/config/env'

/** 2번이 쓰는 슬롯 값 모양 그대로. 문자열 슬롯은 아직 모르면 null, 물었는데 모른다고 하면 "unknown" */
export interface SlotsDto {
  issue_type: string[]
  data_origin: string | null
  counterparty: string | null
  counterparty_use: string | null
  purpose: string | null
  data_items: string | null
  storage: string | null
  counterparty_name: string | null
  sub_vendor_name: string | null
  storage_location: string | null
  ai_training: string | null
  purpose_detail: string | null
  counterparty_relation: string | null
  law_area: string[]
}

/** 되묻기 질문 하나. 보기(options)가 있거나, 글로 받거나(input: "text") 둘 중 하나다 */
export interface QuestionDto {
  slot: string
  text: string
  options?: Array<{ value: string; label: string }>
  input?: 'text'
  placeholder?: string
}

/** 1번이 찾고 2번이 검증한 근거 하나 */
export interface LabeledEvidenceDto {
  chunk_id: string
  text: string
  source_type: string
  source_title: string
  article?: string | null
  status: string
  binding?: string
  warnings?: string[]
}

/** 3번의 판정. 서버 판정 값은 한글이다 ("가능", "조건부 가능", ...) */
export interface JudgeResultDto {
  type: 'result'
  verdict: string
  per_issue: Array<{ issue: string; verdict: string; reason?: string }>
  actions: Array<{ step: number; text: string }>
}

/** 3번이 정보가 모자라 되물은 경우. 선택지 없이 질문 문장만 온다 */
export interface NeedInfoDto {
  type: 'need_info'
  missing: string[]
  question: string
}

export interface QuestionStepDto {
  session_id: string
  type: 'question'
  slots: SlotsDto
  questions: QuestionDto[]
}

export interface ValidatedStepDto {
  session_id: string
  type: 'validated'
  slots: SlotsDto
  labeled: LabeledEvidenceDto[]
  classify_result?: Record<string, unknown>
  /** 3번까지 갔으면 있다 */
  verdict?: JudgeResultDto | NeedInfoDto
  /** 3번 연동을 끈 경우 "skipped" */
  review_status?: 'skipped'
}

/** POST /sessions/{id}/messages, /answers의 응답 */
export type SessionStepDto = QuestionStepDto | ValidatedStepDto

export function createSession(signal?: AbortSignal): Promise<{ session_id: string }> {
  return postJson(env.sessionApiUrl, '/sessions', {}, undefined, signal)
}

export function sendMessage(sessionId: string, message: string, signal?: AbortSignal): Promise<SessionStepDto> {
  return postJson(env.sessionApiUrl, `/sessions/${encodeURIComponent(sessionId)}/messages`, { message }, undefined, signal)
}

/** 되묻기 답. 보기는 value를, 글은 적은 그대로 보낸다 */
export function sendAnswers(sessionId: string, answers: Record<string, string>, signal?: AbortSignal): Promise<SessionStepDto> {
  return postJson(env.sessionApiUrl, `/sessions/${encodeURIComponent(sessionId)}/answers`, { answers }, undefined, signal)
}

/** 추가 질의응답에서 답변에 쓴 근거 */
export interface FollowupEvidenceDto {
  chunk_id: string
  source_title: string
  article: string | null
  /** mandatory | recommended | reference | internal */
  binding: string
}

/** POST /sessions/{id}/followups의 응답. 판정은 바꾸지 않고, 판정을 바꿀 새 사실이 있으면 needs_rereview로 알린다 */
export interface FollowupDto {
  session_id: string
  answer: string
  evidences: FollowupEvidenceDto[]
  needs_rereview: boolean
  rereview_reason: string | null
}

export interface FollowupRequestDto {
  question: string
  /** 앞선 질의응답. 2번은 저장하지 않으니 화면이 들고 있다가 보낸다 */
  history: Array<{ question: string; answer: string }>
  /** 2번이 재시작돼 세션이 없을 때 쓰는 판정 맥락 (3번 이력에서 채운다) */
  context: {
    question: string
    verdict: string | null
    issues: Array<{ issue: string; verdict: string | null; reason: string }>
    actions: string[]
    /** 판정에 쓴 근거 id. 2번이 kb에서 본문을 다시 가져온다 */
    evidence_ids: string[]
  }
}

/** 판정이 끝난 검토에 추가로 묻는다 */
export function askFollowup(sessionId: string, body: FollowupRequestDto, signal?: AbortSignal): Promise<FollowupDto> {
  return postJson(env.sessionApiUrl, `/sessions/${encodeURIComponent(sessionId)}/followups`, body, undefined, signal)
}
