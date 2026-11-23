import { createLocalStore } from '@/shared/lib/local-store'
import type { PausedReview } from '../model/paused'

// 멈춘 검토는 이 브라우저에 둔다. 2번은 세션을 메모리에만 들고 있어 서버가 재시작되면 되묻기 상태가 사라진다.
// 그 경우 화면은 처음 질문으로 다시 검토한다 (PrecheckPage 참고).

type PausedReviews = Record<string, PausedReview>

const isPausedReviews = (value: unknown): value is PausedReviews => typeof value === 'object' && value !== null && !Array.isArray(value)

export const pausedStore = createLocalStore<PausedReviews>('precheck.pausedReviews.v1', {}, isPausedReviews)

// 종류마다 savedAt만 뺀 모양 (savedAt은 저장할 때 붙인다)
type WithoutSavedAt<T> = T extends unknown ? Omit<T, 'savedAt'> : never
type PausedInput = WithoutSavedAt<PausedReview>

/** 멈춘 검토를 저장한다. 같은 세션이면 덮어쓴다 */
export function savePausedReview(review: PausedInput) {
  pausedStore.set((prev) => ({ ...prev, [review.sessionId]: { ...review, savedAt: new Date().toISOString() } as PausedReview }))
}

/** 적던 답을 저장한다 (되묻기 답 또는 사내 판정 되물음에 적은 글) */
export function savePausedDraft(sessionId: string, draft: { answers: Record<string, string> } | { draft: string }) {
  pausedStore.set((prev) => {
    const review = prev[sessionId]
    if (!review) return prev
    const next = review.kind === 'ask' && 'answers' in draft ? { ...review, answers: draft.answers } : review.kind === 'need-info' && 'draft' in draft ? { ...review, draft: draft.draft } : review
    return { ...prev, [sessionId]: { ...next, savedAt: new Date().toISOString() } }
  })
}

export function discardPausedReview(sessionId: string) {
  pausedStore.set((prev) => {
    if (!(sessionId in prev)) return prev
    const { [sessionId]: _removed, ...rest } = prev
    return rest
  })
}

export function readPausedReview(sessionId: string): PausedReview | null {
  return pausedStore.get()[sessionId] ?? null
}

/**
 * 이력의 되물은 기록을 이어서 할 수 있게 멈춘 검토로 만든다. 이미 있으면 적던 답을 살린다.
 * 검토함에서 "이어서 검토"를 누를 때 쓴다.
 */
export function pauseFromNeedInfo(input: { sessionId: string; question: string; needInfoQuestion: string; requester: string | null }) {
  const existing = readPausedReview(input.sessionId)
  savePausedReview({
    kind: 'need-info',
    sessionId: input.sessionId,
    question: input.question,
    requester: input.requester,
    demo: false,
    needInfoQuestion: input.needInfoQuestion,
    draft: existing?.kind === 'need-info' ? existing.draft : '',
  })
}
