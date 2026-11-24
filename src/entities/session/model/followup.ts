import type { FollowupDto, FollowupRequestDto } from '../api/sessionApi'

/** 근거 구속력. 2번이 모르는 값을 주면 참고로 본다 */
export type FollowupBinding = 'mandatory' | 'recommended' | 'reference'

export interface FollowupEvidence {
  chunkId: string
  /** 예) 개인정보 보호법 제17조 제1항 */
  title: string
  binding: FollowupBinding
}

/** 추가 질문 하나와 그 답 */
export interface FollowupTurn {
  id: string
  question: string
  answer: string
  evidences: FollowupEvidence[]
  /** 판정을 바꿀 수 있는 새 사실이 나와 다시 검토해야 하는지 */
  needsRereview: boolean
  rereviewReason: string | null
  askedAt: string
  demo: boolean
}

/** 질문을 보낼 때 함께 보내는 판정 맥락 */
export type FollowupContext = FollowupRequestDto['context']

/** 2번에 보내는 앞선 질의응답은 최근 것만 */
export const MAX_FOLLOWUP_HISTORY = 5

const BINDINGS: readonly string[] = ['mandatory', 'recommended', 'reference'] satisfies FollowupBinding[]

function toBinding(value: string): FollowupBinding {
  return BINDINGS.includes(value) ? (value as FollowupBinding) : 'reference'
}

export function toFollowupRequest(question: string, history: FollowupTurn[], context: FollowupContext): FollowupRequestDto {
  return {
    question,
    // 다시 검토하라고 한 질의응답은 처음 판정과 다른 가정이라 다음 질문의 맥락에서 뺀다
    history: history
      .filter((turn) => !turn.needsRereview)
      .slice(-MAX_FOLLOWUP_HISTORY)
      .map((turn) => ({ question: turn.question, answer: turn.answer })),
    context,
  }
}

export function toFollowupTurn(dto: FollowupDto, question: string, askedAt: Date, demo: boolean): FollowupTurn {
  return {
    id: `${askedAt.getTime().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
    question,
    answer: dto.answer,
    evidences: dto.evidences.map((evidence) => ({
      chunkId: evidence.chunk_id,
      title: [evidence.source_title, evidence.article].filter(Boolean).join(' '),
      binding: toBinding(evidence.binding),
    })),
    needsRereview: dto.needs_rereview,
    rereviewReason: dto.needs_rereview ? dto.rereview_reason : null,
    askedAt: askedAt.toISOString(),
    demo,
  }
}

/** 새 사실로 다시 검토할 때 입력칸에 넣을 글. 처음 질문 뒤에 새로 알게 된 내용을 붙인다 */
export function toRereviewDraft(originalQuestion: string, followupQuestion: string): string {
  return `${originalQuestion.trim()}\n\n추가로 확인된 내용: ${followupQuestion.trim()}`
}