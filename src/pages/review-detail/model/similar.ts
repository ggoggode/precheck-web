import type { HistoryEntry } from '@/entities/review'

/** 상세 화면에 보여줄 비슷한 지난 검토 수 */
export const SIMILAR_LIMIT = 3

// 같은 업체가 쟁점 하나 겹치는 것보다 훨씬 강한 신호다
const SCORE = { counterparty: 3, subVendor: 2, issue: 1 } as const

export interface SimilarReview {
  entry: HistoryEntry
  /** 왜 비슷한지. 예) ["같은 업체", "같은 쟁점: 위탁"] */
  reasons: string[]
}

const norm = (name: string | null) => (name ? name.replace(/\s+/g, '').toLowerCase() : null)

/**
 * 지금 검토와 같은 업체·하위 업체를 다뤘거나 쟁점이 겹치는 지난 검토. 판정이 난 검토만 고른다.
 * 점수(업체 3, 하위 업체 2, 겹친 쟁점마다 1)가 높은 순, 같으면 최근 순이다. 이유를 사람이 볼 수 있게 함께 준다.
 * 질문과 업체가 같은 검토가 여러 번이면 가장 최근 것만 남긴다.
 */
export function findSimilarReviews(current: HistoryEntry, entries: HistoryEntry[], limit = SIMILAR_LIMIT): SimilarReview[] {
  const issues = new Set(current.issues.map((issue) => issue.issue))
  const counterparty = norm(current.counterparty)
  const subVendor = norm(current.subVendor)

  const scored = entries
    .filter((entry) => entry.sessionId !== current.sessionId && entry.outcome.kind === 'verdict')
    .map((entry) => {
      const reasons: string[] = []
      let score = 0
      if (counterparty && norm(entry.counterparty) === counterparty) {
        score += SCORE.counterparty
        reasons.push('같은 업체')
      }
      if (subVendor && norm(entry.subVendor) === subVendor) {
        score += SCORE.subVendor
        reasons.push('같은 하위 업체')
      }
      const shared = [...new Set(entry.issues.map((issue) => issue.issue))].filter((issue) => issues.has(issue))
      if (shared.length > 0) {
        score += shared.length * SCORE.issue
        reasons.push(`같은 쟁점: ${shared.join(', ')}`)
      }
      return { entry, reasons, score }
    })
    .filter((item) => item.score > 0)

  scored.sort((a, b) => b.score - a.score || b.entry.createdAt.getTime() - a.entry.createdAt.getTime())
  // 같은 질문을 같은 업체로 여러 번 검토했으면 가장 최근 것 하나만 (정렬 뒤라 먼저 나온 것이 최근이다)
  const seen = new Set<string>()
  const unique = scored.filter(({ entry }) => {
    const key = `${norm(entry.question)}|${norm(entry.counterparty)}`
    if (seen.has(key)) return false
    seen.add(key)
    return true
  })
  return unique.slice(0, limit).map(({ entry, reasons }) => ({ entry, reasons }))
}