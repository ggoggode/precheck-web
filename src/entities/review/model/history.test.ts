import { describe, expect, it } from 'vitest'
import type { LogSummaryDto } from '../api/historyApi'
import { latestPerSession, toHistoryEntry, toIssueStats } from './history'

const dto: LogSummaryDto = {
  id: 7,
  session_id: 's1',
  question: '재위탁 승인해도 되나요?',
  response_type: 'result',
  verdict: '조건부 가능',
  issues: ['재위탁', 'AI 학습 활용'],
  internal_enabled: true,
  created_at: '2026-11-13T00:18:28.700636',
}

describe('toHistoryEntry', () => {
  it('판정이 있으면 판정 결과로 바꾼다', () => {
    const entry = toHistoryEntry(dto)
    expect(entry.outcome).toEqual({ kind: 'verdict', verdict: '조건부 가능' })
    // 쟁점별 판정이 없는 예전 응답이면 쟁점 이름만 옮긴다
    expect(entry.issues).toEqual([
      { issue: '재위탁', verdict: null, reason: '' },
      { issue: 'AI 학습 활용', verdict: null, reason: '' },
    ])
    expect(entry.internalEnabled).toBe(true)
  })

  it('업체 이름을 옮기고, 없거나 빈 값이면 null로 둔다', () => {
    const entry = toHistoryEntry({ ...dto, counterparty_name: 'B고객센터', sub_vendor_name: '베타AI' })
    expect([entry.counterparty, entry.subVendor]).toEqual(['B고객센터', '베타AI'])
    expect(toHistoryEntry(dto).counterparty).toBeNull()
    expect(toHistoryEntry({ ...dto, counterparty_name: '', sub_vendor_name: null }).subVendor).toBeNull()
  })

  it('쟁점별 판정과 이유를 옮긴다', () => {
    const entry = toHistoryEntry({
      ...dto,
      per_issue: [
        { issue: '재위탁', verdict: '가능', reason: '계약상 허용' },
        { issue: '국외 이전', verdict: '불가', reason: '계약상 국외 이전 불가' },
      ],
    })
    expect(entry.issues).toEqual([
      { issue: '재위탁', verdict: '가능', reason: '계약상 허용' },
      { issue: '국외 이전', verdict: '불가', reason: '계약상 국외 이전 불가' },
    ])
  })

  it('시간대 표시가 없는 시각은 UTC로 읽는다', () => {
    expect(toHistoryEntry(dto).createdAt.toISOString()).toBe('2026-11-13T00:18:28.700Z')
  })

  it('판정이 없으면 되물은 기록으로 본다', () => {
    const entry = toHistoryEntry({ ...dto, response_type: 'need_info', verdict: null, issues: [], need_info_question: '업체명을 다시 확인해 주세요.' })
    expect(entry.outcome).toEqual({ kind: 'need-info', question: '업체명을 다시 확인해 주세요.' })
  })

  it('모르는 판정 값이 와도 깨지지 않고 되물은 기록으로 본다', () => {
    expect(toHistoryEntry({ ...dto, verdict: '?' }).outcome).toEqual({ kind: 'need-info', question: null })
  })
})

describe('toIssueStats', () => {
  const stats = toIssueStats({
    total: 7,
    need_info: 1,
    overall: { 가능: 1, '조건부 가능': 4, 불가: 1 },
    by_issue: {
      '국외 이전': { 불가: 1 },
      재위탁: { 가능: 2, '조건부 가능': 4 },
      'AI 학습 활용': { 가능: 6 },
    },
  })

  it('판정 4종을 정해진 순서로 채우고 없는 판정은 0건으로 둔다', () => {
    expect(stats.overall).toEqual([
      { verdict: '가능', count: 1 },
      { verdict: '조건부 가능', count: 4 },
      { verdict: '불가', count: 1 },
      { verdict: '판단 불가', count: 0 },
    ])
    expect(stats.needInfo).toBe(1)
  })

  it('쟁점 7종을 모두 내고, 기록이 많은 순으로 놓되 기록 없는 쟁점은 뒤에 둔다', () => {
    expect(stats.byIssue.map((row) => [row.issue, row.total])).toEqual([
      ['재위탁', 6],
      ['AI 학습 활용', 6],
      ['국외 이전', 1],
      ['위탁', 0],
      ['제3자 제공', 0],
      ['광고성 정보', 0],
      ['목적 외 이용', 0],
    ])
  })

  it('목록에 없는 쟁점이 서버에서 와도 빠뜨리지 않는다', () => {
    const rows = toIssueStats({ total: 1, need_info: 0, overall: { 가능: 1 }, by_issue: { '새 쟁점': { 가능: 1 } } }).byIssue
    expect(rows[0]).toMatchObject({ issue: '새 쟁점', total: 1 })
    expect(rows).toHaveLength(8)
  })
})

describe('latestPerSession', () => {
  it('세션마다 가장 나중 기록만 남기고 순서는 그대로 둔다', () => {
    const entries = [
      toHistoryEntry({ ...dto, id: 9, session_id: 'b' }),
      toHistoryEntry({ ...dto, id: 8, session_id: 'a', response_type: 'result' }),
      toHistoryEntry({ ...dto, id: 5, session_id: 'a', response_type: 'need_info', verdict: null }),
      toHistoryEntry({ ...dto, id: 3, session_id: 'c' }),
    ]
    expect(latestPerSession(entries).map((e) => [e.sessionId, e.id])).toEqual([
      ['b', 9],
      ['a', 8],
      ['c', 3],
    ])
  })
})
