import { describe, expect, it } from 'vitest'
import type { HistoryEntry } from '@/entities/review'
import { findSimilarReviews } from './similar'

let nextId = 1
const entry = (over: Partial<HistoryEntry> & { issueNames?: string[] }): HistoryEntry => ({
  id: nextId++,
  sessionId: over.sessionId ?? `sess_${nextId}`,
  question: over.question ?? `질문 ${nextId}`,
  counterparty: over.counterparty ?? null,
  subVendor: over.subVendor ?? null,
  outcome: over.outcome ?? { kind: 'verdict', verdict: '조건부 가능' },
  issues: (over.issueNames ?? []).map((issue) => ({ issue, verdict: null, reason: '' })),
  internalEnabled: true,
  createdAt: over.createdAt ?? new Date('2026-11-20T00:00:00Z'),
})

const current = entry({ sessionId: 'now', counterparty: 'B고객센터', subVendor: '감마AI', issueNames: ['위탁', '재위탁'] })

describe('findSimilarReviews', () => {
  it('업체가 같은 검토를 쟁점만 겹치는 검토보다 앞에 두고 이유를 붙인다', () => {
    const sameVendor = entry({ counterparty: 'B 고객센터', issueNames: ['광고성 정보'] })
    const sameIssues = entry({ counterparty: 'A고객센터', issueNames: ['위탁', '재위탁'] })
    const result = findSimilarReviews(current, [sameIssues, sameVendor])
    expect(result.map((r) => r.entry)).toEqual([sameVendor, sameIssues])
    expect(result[0].reasons).toEqual(['같은 업체'])
    expect(result[1].reasons).toEqual(['같은 쟁점: 위탁, 재위탁'])
  })

  it('하위 업체가 같아도 비슷한 것으로 본다', () => {
    const sameSub = entry({ counterparty: 'C고객센터', subVendor: '감마AI' })
    expect(findSimilarReviews(current, [sameSub])[0].reasons).toEqual(['같은 하위 업체'])
  })

  it('자기 자신, 되물은 검토, 겹치는 게 없는 검토는 뺀다', () => {
    const self = entry({ sessionId: 'now', counterparty: 'B고객센터' })
    const needInfo = entry({ counterparty: 'B고객센터', outcome: { kind: 'need-info', question: null } })
    const unrelated = entry({ counterparty: 'Z업체', issueNames: ['파기'] })
    expect(findSimilarReviews(current, [self, needInfo, unrelated])).toEqual([])
  })

  it('점수가 같으면 최근 검토가 먼저이고, 개수를 자른다', () => {
    const older = entry({ counterparty: 'B고객센터', createdAt: new Date('2026-10-01T00:00:00Z') })
    const newer = entry({ counterparty: 'B고객센터', createdAt: new Date('2026-11-01T00:00:00Z') })
    const third = entry({ counterparty: 'B고객센터', createdAt: new Date('2026-09-01T00:00:00Z') })
    const fourth = entry({ counterparty: 'B고객센터', createdAt: new Date('2026-08-01T00:00:00Z') })
    expect(findSimilarReviews(current, [older, third, newer, fourth]).map((r) => r.entry)).toEqual([newer, older, third])
  })

  it('질문과 업체가 같은 검토는 최근 것 하나만 남긴다', () => {
    const first = entry({ counterparty: 'B고객센터', question: '같은 질문', createdAt: new Date('2026-11-20T00:00:00Z') })
    const repeat = entry({ counterparty: 'B 고객센터', question: '같은  질문', createdAt: new Date('2026-11-22T00:00:00Z') })
    const other = entry({ counterparty: 'B고객센터', question: '다른 질문', createdAt: new Date('2026-11-01T00:00:00Z') })
    expect(findSimilarReviews(current, [first, repeat, other]).map((r) => r.entry)).toEqual([repeat, other])
  })
})