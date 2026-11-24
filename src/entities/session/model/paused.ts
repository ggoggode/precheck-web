import type { AskQuestion, KnownSlot } from './session'

/**
 * 끝내지 못하고 멈춘 검토. 답을 모르면 다른 사람에게 물어보고 나중에 이어서 한다.
 * - ask: 2번이 되물은 질문에 답하는 중. 같은 세션으로 이어서 답한다
 * - need-info: 3번이 정보가 모자라 되물었다. 적은 내용을 처음 질문에 붙여 새로 검토한다
 */
export type PausedReview =
  | {
      kind: 'ask'
      sessionId: string
      question: string
      /** 누가 물어봤는지. 모르면 null */
      requester: string | null
      demo: boolean
      known: KnownSlot[]
      questions: AskQuestion[]
      /** 몇 번째 되묻기인지 */
      round: number
      /** 지금까지 고르거나 적은 답 */
      answers: Record<string, string>
      savedAt: string
    }
  | {
      kind: 'need-info'
      sessionId: string
      question: string
      requester: string | null
      demo: boolean
      /** 3번이 물은 질문 */
      needInfoQuestion: string
      /** 지금까지 적은 답 */
      draft: string
      savedAt: string
    }

/** 목록에 보여줄 진행 상황 한 줄 */
export function pausedStatus(review: PausedReview): string {
  if (review.kind === 'need-info') return review.draft.trim() ? '사내 판정 정보 · 답 작성 중' : '사내 판정 정보 · 답 필요'
  const answered = review.questions.filter((q) => (review.answers[q.slot] ?? '').trim()).length
  return `추가 정보 ${answered}/${review.questions.length}개 답함`
}

/** 최근에 손댄 것부터 */
export function sortPaused(reviews: PausedReview[]): PausedReview[] {
  return [...reviews].sort((a, b) => b.savedAt.localeCompare(a.savedAt))
}
