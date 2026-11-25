import { describe, expect, it } from 'vitest'
import type { HistoryEntry } from '@/entities/review'
import type { ProcessStatus, ReviewRecord } from '@/entities/review-request'
import { buildProcessingSummary, deptOf, formatDuration } from './processing'

const NOW = new Date('2026-11-25T12:00:00Z')
const hoursAgo = (h: number) => new Date(NOW.getTime() - h * 3600_000)

let n = 0
const entry = (createdAt: Date): HistoryEntry => {
  n += 1
  return {
    id: n, sessionId: `s${n}`, question: `질문 ${n}`, counterparty: null, subVendor: null,
    outcome: { kind: 'verdict', verdict: '조건부 가능' }, issues: [], internalEnabled: true, createdAt,
  }
}

const record = (sessionId: string, status: ProcessStatus | null, requester: string | null, savedAt?: Date): ReviewRecord => ({
  sessionId, question: '', createdAt: '', author: null, verdict: null, demo: false, requester,
  process: status ? { status, finalVerdict: null, savedAt: (savedAt ?? NOW).toISOString(), savedBy: '담당자' } : null,
  request: null, memos: [], editedDocuments: {},
})

describe('buildProcessingSummary', () => {
  const a = entry(hoursAgo(50)) // 답변 대기, 마케팅팀 → 가장 오래 기다림
  const b = entry(hoursAgo(30)) // 검토 중, 마케팅팀
  const c = entry(hoursAgo(10)) // 답변 완료 (2시간 걸림), CS팀
  const d = entry(hoursAgo(40)) // 답변 완료 (30시간 걸림), 요청자 없음
  const records = {
    [b.sessionId]: record(b.sessionId, '검토 중', '마케팅팀 김철수'),
    [a.sessionId]: record(a.sessionId, null, '마케팅팀 홍길동'),
    [c.sessionId]: record(c.sessionId, '답변 완료', 'CS팀 이영희', hoursAgo(8)),
    [d.sessionId]: record(d.sessionId, '답변 완료', null, hoursAgo(10)),
  }
  const summary = buildProcessingSummary([a, b, c, d], records, NOW)

  it('처리 상태별로 센다 (기록이 없으면 답변 대기)', () => {
    expect(summary.total).toBe(4)
    expect(summary.byStatus).toEqual([
      { status: '답변 대기', count: 1 },
      { status: '검토 중', count: 1 },
      { status: '요청자 확인 중', count: 0 },
      { status: '답변 완료', count: 2 },
    ])
  })

  it('답변까지 걸린 시간의 중앙값과 24시간 안 비율을 낸다', () => {
    expect(summary.answerTime).toEqual({ count: 2, medianMs: 16 * 3600_000, within24hPercent: 50 })
  })

  it('요청 부서별로 세고, 요청자가 없는 건은 따로 센다', () => {
    expect(summary.byDept).toEqual([
      { dept: '마케팅팀', total: 2, open: 2 },
      { dept: 'CS팀', total: 1, open: 0 },
    ])
    expect(summary.noRequester).toBe(1)
  })

  it('답변 완료가 아닌 검토를 오래 기다린 순으로', () => {
    expect(summary.waiting.map((w) => [w.entry.sessionId, w.status, w.requester])).toEqual([
      [a.sessionId, '답변 대기', '마케팅팀 홍길동'],
      [b.sessionId, '검토 중', '마케팅팀 김철수'],
    ])
  })

  it('답변 완료가 없으면 걸린 시간은 null', () => {
    expect(buildProcessingSummary([a], records, NOW).answerTime).toBeNull()
  })
})

describe('deptOf', () => {
  it('첫 단어를 부서로 본다', () => {
    expect(deptOf('마케팅팀 홍길동')).toBe('마케팅팀')
    expect(deptOf('  인사팀  ')).toBe('인사팀')
    expect(deptOf(null)).toBeNull()
    expect(deptOf('  ')).toBeNull()
  })
})

describe('formatDuration', () => {
  it('길이에 맞는 단위로', () => {
    expect(formatDuration(5 * 60000)).toBe('5분')
    expect(formatDuration(16 * 3600_000)).toBe('16시간')
    expect(formatDuration(3.5 * 3600_000)).toBe('3.5시간')
    expect(formatDuration(3 * 24 * 3600_000)).toBe('3일')
  })
})
