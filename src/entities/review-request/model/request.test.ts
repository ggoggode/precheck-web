import { describe, expect, it } from 'vitest'
import { countOpen, finalVerdictOnSave, isOpen, isOwnedBy, processStatusOf, requesterOf, type ProcessStatus, type ReviewRecord } from './request'

const me = { id: 'u1', name: '홍길동', dept: '마케팅팀' }

const record = (sessionId: string, status: ProcessStatus | null = null, patch: Partial<ReviewRecord> = {}): ReviewRecord => ({
  sessionId,
  question: '질문',
  createdAt: '2026-11-20T00:00:00Z',
  author: null,
  verdict: null,
  demo: false,
  requester: null,
  process: status && { status, finalVerdict: null, savedAt: '2026-11-20T00:00:00Z', savedBy: '담당자' },
  request: null,
  memos: [],
  editedDocuments: {},
  ...patch,
})

describe('processStatusOf, isOpen', () => {
  it('처리 기록이 없으면 답변 대기이고, 답변 완료가 아니면 열린 검토다', () => {
    expect(processStatusOf(null)).toBe('답변 대기')
    expect(processStatusOf(record('a'))).toBe('답변 대기')
    expect(processStatusOf(record('a', '요청자 확인 중'))).toBe('요청자 확인 중')
    expect([isOpen(null), isOpen(record('a', '검토 중')), isOpen(record('a', '답변 완료'))]).toEqual([true, true, false])
  })
})

describe('countOpen', () => {
  it('이력의 세션과 기록을 겹치지 않게 합쳐 끝나지 않은 것만 센다', () => {
    const records = { b: record('b', '답변 완료'), c: record('c', '검토 중'), local: record('local') }
    // a: 기록 없음(답변 대기), b: 답변 완료, c: 검토 중, local: 이력에 없는 기록
    expect(countOpen(['a', 'b', 'c'], records)).toBe(3)
  })
})

describe('isOwnedBy', () => {
  it('시작했거나 요청한 사람이면 자기 검토다', () => {
    expect(isOwnedBy(record('a', null, { author: me }), 'u1')).toBe(true)
    expect(isOwnedBy(record('a', null, { request: { requestedAt: '', requestedBy: me, message: '', reply: null } }), 'u1')).toBe(true)
    expect(isOwnedBy(record('a'), 'u1')).toBe(false)
  })
})

describe('finalVerdictOnSave', () => {
  it('고른 판정이 있으면 그것을, 완료인데 고르지 않았으면 AI 판정을 쓴다', () => {
    expect(finalVerdictOnSave('검토 중', '불가', '가능')).toBe('불가')
    expect(finalVerdictOnSave('답변 완료', null, '조건부 가능')).toBe('조건부 가능')
    expect(finalVerdictOnSave('요청자 확인 중', null, '가능')).toBeNull()
  })
})

describe('requesterOf', () => {
  it('담당자가 적은 요청자를, 없으면 직원 요청의 요청자를 쓴다', () => {
    expect(requesterOf(record('a', null, { requester: '마케팅팀 김철수' }))).toBe('마케팅팀 김철수')
    expect(requesterOf(record('a', null, { request: { requestedAt: '', requestedBy: me, message: '', reply: null } }))).toBe('마케팅팀 홍길동')
    expect(requesterOf(record('a'))).toBeNull()
  })
})
