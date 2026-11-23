import type { QuestionDto, SessionStepDto, SlotsDto } from '../api/sessionApi'
import { SLOT_KEYS, SLOT_LABEL, slotLabel, slotValueText } from './slots'

/** session이 되묻기를 최대 몇 번 하는지. 넘으면 지금 정보로 검토한다 */
export const MAX_ASK_ROUNDS = 3

/** 지금까지 파악한 조건 하나 */
export interface KnownSlot {
  slot: string
  label: string
  value: string
}

/** 되묻기 질문 하나. choices가 null이면 글로 받는다 */
export interface AskQuestion {
  slot: string
  label: string
  text: string
  choices: Array<{ value: string; label: string }> | null
  placeholder: string | null
}

/** 쟁점 하나의 판정과 이유 */
export interface JudgedIssue {
  issue: string
  verdict: string
  reason: string
}

/** 질문이나 되묻기 답을 보낸 뒤의 상태 */
export type SessionStep =
  /** session이 정보를 더 물었다 */
  | { kind: 'ask'; sessionId: string; known: KnownSlot[]; questions: AskQuestion[] }
  /** action이 판정했다. verdict는 서버의 한글 판정 값. actions는 진행하려면 해야 할 일(조건) */
  | { kind: 'judged'; sessionId: string; verdict: string; issues: JudgedIssue[]; actions: string[]; evidenceCount: number }
  /** action이 정보가 모자라 되물었다 (선택지 없이 질문 문장만 온다) */
  | { kind: 'need-info'; sessionId: string; question: string; missing: string[] }
  /** 3번 연동이 꺼져 있어 근거 검증·분류까지만 했다 */
  | { kind: 'skipped'; sessionId: string; evidenceCount: number }

function toKnownSlots(slots: SlotsDto, pending: Set<string>): KnownSlot[] {
  return SLOT_KEYS.flatMap((key) => {
    if (pending.has(key)) return []
    const value = slotValueText(key, slots[key])
    return value === null ? [] : [{ slot: key, label: SLOT_LABEL[key], value }]
  })
}

function toAskQuestion(q: QuestionDto): AskQuestion {
  return {
    slot: q.slot,
    label: slotLabel(q.slot),
    text: q.text,
    choices: q.options && q.options.length > 0 ? q.options : null,
    placeholder: q.placeholder ?? null,
  }
}

export function toSessionStep(dto: SessionStepDto): SessionStep {
  const sessionId = dto.session_id
  if (dto.type === 'question') {
    const pending = new Set(dto.questions.map((q) => q.slot))
    return { kind: 'ask', sessionId, known: toKnownSlots(dto.slots, pending), questions: dto.questions.map(toAskQuestion) }
  }
  const verdict = dto.verdict
  if (verdict?.type === 'result') {
    return {
      kind: 'judged',
      sessionId,
      verdict: verdict.verdict,
      issues: verdict.per_issue.map((p) => ({ issue: p.issue, verdict: p.verdict, reason: p.reason ?? '' })),
      actions: [...verdict.actions].sort((a, b) => a.step - b.step).map((a) => a.text),
      evidenceCount: dto.labeled.length,
    }
  }
  if (verdict?.type === 'need_info') {
    return { kind: 'need-info', sessionId, question: verdict.question, missing: verdict.missing }
  }
  return { kind: 'skipped', sessionId, evidenceCount: dto.labeled.length }
}

/**
 * 되묻기 답을 2번에 보낼 모양으로. 고르지 않은 보기 질문은 "unknown"(모름), 비운 글 질문은 ""로 보낸다.
 * skip이면 모두 모른다고 보낸다.
 */
export function toAnswerPayload(questions: AskQuestion[], answers: Record<string, string>, skip = false): Record<string, string> {
  return Object.fromEntries(
    questions.map((q) => {
      const value = skip ? '' : (answers[q.slot] ?? '').trim()
      return [q.slot, value || (q.choices ? 'unknown' : '')]
    }),
  )
}

/** action이 되물은 질문에 사용자가 적은 답을 붙여 새 질문을 만든다 */
export function withExtraInfo(question: string, extra: string): string {
  const text = extra.trim()
  return text ? `${question.trim()}\n추가 정보: ${text}` : question.trim()
}
