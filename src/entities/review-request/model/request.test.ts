import { describe, expect, it } from 'vitest'
import type { ReviewRecordDto } from '../api/requestApi'
import {
  blankRecord,
  countOpen,
  finalVerdictOnSave,
  isLocalOnlySession,
  isOpen,
  isOwnedBy,
  MEMO_TAGS,
  mergeRecords,
  PROCESS_STATUSES,
  processStatusOf,
  requesterOf,
  toServerRecord,
  type ProcessStatus,
  type ReviewRecord,
  type ServerRecord,
} from './request'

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

describe('toServerRecord', () => {
  const dto = (patch: Partial<ReviewRecordDto> = {}): ReviewRecordDto => ({ session_id: 's1', requester: null, process: null, memos: [], ...patch })

  it('처리 상태를 저장한 적이 없으면 process가 null이다', () => {
    expect(toServerRecord(dto({ requester: '마케팅팀 홍길동' }))).toEqual({ sessionId: 's1', requester: '마케팅팀 홍길동', process: null, memos: [] })
  })

  it.each(PROCESS_STATUSES)('처리 상태 %s를 그대로 옮기고, 시간대 표시가 없는 시각은 UTC로 읽는다', (status) => {
    const saved = toServerRecord(dto({ process: { status, final_verdict: '불가', saved_at: '2026-11-25T09:00:00.123456', saved_by: '김담당' } }))
    expect(saved.process).toEqual({ status, finalVerdict: '불가', savedAt: '2026-11-25T09:00:00.123Z', savedBy: '김담당' })
  })

  it('시간대 표시가 있는 시각은 그대로 읽는다', () => {
    const saved = toServerRecord(dto({ process: { status: '검토 중', final_verdict: null, saved_at: '2026-11-25T18:00:00+09:00', saved_by: null } }))
    expect(saved.process?.savedAt).toBe('2026-11-25T09:00:00.000Z')
  })

  it('모르는 처리 상태는 저장하지 않은 것으로 본다', () => {
    expect(toServerRecord(dto({ process: { status: '보류', final_verdict: null, saved_at: '2026-11-25T09:00:00', saved_by: null } })).process).toBeNull()
  })

  it.each(MEMO_TAGS)('메모 태그 %s를 그대로 옮긴다', (tag) => {
    const saved = toServerRecord(dto({ memos: [{ id: 7, author: '김담당', text: '계약서 확인', tag, created_at: '2026-11-25T09:00:00' }] }))
    expect(saved.memos).toEqual([{ id: '7', author: '김담당', at: '2026-11-25T09:00:00.000Z', text: '계약서 확인', tag }])
  })

  it('모르는 메모 태그는 참고로 본다', () => {
    expect(toServerRecord(dto({ memos: [{ id: 1, author: '김담당', text: '메모', tag: '기타', created_at: '2026-11-25T09:00:00' }] })).memos[0].tag).toBe('참고')
  })
})

describe('mergeRecords', () => {
  const savedProcess = { status: '답변 완료', finalVerdict: '불가', savedAt: '2026-11-25T09:00:00.000Z', savedBy: '김담당' } as const
  const memo = { id: '1', author: '김담당', at: '2026-11-25T09:00:00.000Z', text: '메모', tag: '참고' } as const
  const server = (sessionId: string, patch: Partial<ServerRecord> = {}): ServerRecord => ({ sessionId, requester: null, process: null, memos: [], ...patch })

  it('3번에만 있는 세션은 빈 기록에 3번 값을 얹는다', () => {
    const merged = mergeRecords({}, { s1: server('s1', { requester: '물류팀', process: savedProcess, memos: [memo] }) })
    expect(merged.s1).toEqual({ ...blankRecord('s1'), requester: '물류팀', process: savedProcess, memos: [memo] })
  })

  it('이 브라우저에만 있는 세션은 처리 상태와 메모가 비어 있다 (예전에 브라우저에 저장한 값은 쓰지 않는다)', () => {
    const local = record('s1', '답변 완료', { memos: [memo], question: '질문', verdict: '가능', editedDocuments: { reply: '고친 글' } })
    const merged = mergeRecords({ s1: local }, {})
    expect(merged.s1).toEqual({ ...local, process: null, memos: [] })
    expect(processStatusOf(merged.s1)).toBe('답변 대기')
  })

  it('양쪽에 있으면 처리 상태와 메모는 3번 것, 질문·판정·확인 요청·고친 문서는 이 브라우저 것이다', () => {
    const request = { requestedAt: '2026-11-24T00:00:00Z', requestedBy: me, message: '', reply: null }
    const local = record('s1', '검토 중', { question: '질문', verdict: '조건부 가능', author: me, request, editedDocuments: { reply: '고친 글' } })
    const merged = mergeRecords({ s1: local }, { s1: server('s1', { process: savedProcess, memos: [memo] }) })
    expect(merged.s1).toEqual({ ...local, process: savedProcess, memos: [memo] })
  })

  it.each([
    { local: '마케팅팀 홍길동', saved: 'CS팀 박직원', shown: 'CS팀 박직원' },
    { local: '마케팅팀 홍길동', saved: null, shown: '마케팅팀 홍길동' },
    { local: null, saved: 'CS팀 박직원', shown: 'CS팀 박직원' },
    { local: null, saved: null, shown: null },
  ])('요청자는 3번 값($saved)이 먼저고, 없으면 이 브라우저 값($local)이다', ({ local, saved, shown }) => {
    const merged = mergeRecords({ s1: record('s1', null, { requester: local }) }, { s1: server('s1', { requester: saved }) })
    expect(merged.s1.requester).toBe(shown)
  })

  it('데모 검토는 이 브라우저의 기록을 그대로 쓰고, 3번에 같은 id가 있어도 쓰지 않는다', () => {
    const local = record('demo_abc', '답변 완료', { demo: true, memos: [memo] })
    const merged = mergeRecords({ demo_abc: local }, { demo_abc: server('demo_abc', { process: { ...savedProcess, status: '검토 중' } }), demo_only: server('demo_only') })
    expect(merged).toEqual({ demo_abc: local })
  })

  it('세션마다 따로 합친다', () => {
    const merged = mergeRecords({ a: record('a'), demo_b: record('demo_b', '검토 중') }, { a: server('a', { process: savedProcess }), c: server('c', { memos: [memo] }) })
    expect(Object.keys(merged).sort()).toEqual(['a', 'c', 'demo_b'])
    expect([processStatusOf(merged.a), processStatusOf(merged.demo_b), processStatusOf(merged.c)]).toEqual(['답변 완료', '검토 중', '답변 대기'])
    expect(countOpen(['a', 'x'], merged)).toBe(3) // demo_b, c, x
  })
})

describe('isLocalOnlySession', () => {
  it('데모 세션만 이 브라우저에 저장한다', () => {
    expect([isLocalOnlySession('demo_abc'), isLocalOnlySession('s1-B고객센터'), isLocalOnlySession('a-demo_'), isLocalOnlySession('')]).toEqual([true, false, false, false])
  })
})
