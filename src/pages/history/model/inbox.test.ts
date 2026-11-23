import { describe, expect, it } from 'vitest'
import type { HistoryEntry } from '@/entities/review'
import type { ReviewRecord } from '@/entities/review-request'
import { matchesFilter, matchesSearch, toInboxRows } from './inbox'

const entry = (sessionId: string, id: number, createdAt: string): HistoryEntry => ({
  id,
  sessionId,
  question: `질문 ${sessionId}`,
  counterparty: 'B고객센터',
  subVendor: null,
  outcome: { kind: 'verdict', verdict: '조건부 가능' },
  issues: [],
  internalEnabled: true,
  createdAt: new Date(createdAt),
})

const me = { id: 'u1', name: '홍길동', dept: '마케팅팀' }

const record = (sessionId: string, patch: Partial<ReviewRecord> = {}): ReviewRecord => ({
  sessionId,
  question: `기록 ${sessionId}`,
  createdAt: '2026-11-21T00:00:00.000Z',
  author: null,
  verdict: null,
  demo: false,
  requester: null,
  process: null,
  request: null,
  memos: [],
  editedDocuments: {},
  ...patch,
})

describe('toInboxRows', () => {
  const rows = toInboxRows(
    [entry('a', 10, '2026-11-20T00:00:00Z'), entry('b', 11, '2026-11-19T00:00:00Z')],
    {
      b: record('b', {
        process: { status: '답변 완료', finalVerdict: '불가', savedAt: '2026-11-22T01:00:00.000Z', savedBy: '담당자' },
        request: { requestedAt: '2026-11-22T00:00:00.000Z', requestedBy: me, message: '', reply: null },
      }),
      demo1: record('demo1', { verdict: '조건부 가능', demo: true, author: me }),
    },
    'u1',
  )

  it('이력과 기록을 세션으로 묶고, 최근에 바뀐 것부터 놓는다', () => {
    expect(rows.map((r) => r.sessionId)).toEqual(['b', 'demo1', 'a'])
  })

  it('처리 기록이 있으면 상태와 최종 판정을 붙인다. 질문은 3번 이력의 것을 쓴다', () => {
    const b = rows[0]
    expect([b.question, b.logId, b.status, b.finalVerdict, b.mine]).toEqual(['질문 b', 11, '답변 완료', '불가', true])
    expect(rows.find((r) => r.sessionId === 'a')?.status).toBe('답변 대기')
    // 직원 요청만 있으면 요청자는 요청한 직원
    expect(b.requester).toBe('마케팅팀 홍길동')
    expect(b.updatedAt.toISOString()).toBe('2026-11-22T01:00:00.000Z')
  })

  it('3번에 없는 기록은 남긴 판정으로 보여준다', () => {
    const demo = rows[1]
    expect([demo.logId, demo.outcome, demo.demo, demo.mine]).toEqual([null, { kind: 'verdict', verdict: '조건부 가능' }, true, true])
  })

  it('필터와 검색으로 고른다', () => {
    expect(rows.filter((r) => matchesFilter(r, 'done')).map((r) => r.sessionId)).toEqual(['b'])
    expect(rows.filter((r) => matchesFilter(r, 'open')).map((r) => r.sessionId)).toEqual(['demo1', 'a'])
    expect(rows.filter((r) => matchesSearch(r, '마케팅')).map((r) => r.sessionId)).toEqual(['b'])
    expect(rows.filter((r) => matchesSearch(r, 'b고객')).length).toBe(2)
  })
})
