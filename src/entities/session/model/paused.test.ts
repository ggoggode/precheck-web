import { describe, expect, it } from 'vitest'
import { pausedStatus, sortPaused, type PausedReview } from './paused'

const ask: PausedReview = {
  kind: 'ask',
  sessionId: 's1',
  question: '질문',
  requester: null,
  demo: false,
  known: [],
  questions: [
    { slot: 'counterparty_use', label: '상대의 이용 방식', text: '맡긴 일만 하나요?', choices: [{ value: 'own_use', label: '자기 용도로도 씀' }], placeholder: null },
    { slot: 'counterparty_name', label: '상대 업체', text: '업체 이름은?', choices: null, placeholder: null },
  ],
  round: 1,
  answers: { counterparty_use: 'own_use', counterparty_name: ' ' },
  savedAt: '2026-11-22T05:00:00.000Z',
}

const needInfo: PausedReview = { kind: 'need-info', sessionId: 's2', question: '질문', requester: null, demo: false, needInfoQuestion: '출처는?', draft: '', savedAt: '2026-11-22T06:00:00.000Z' }

describe('pausedStatus', () => {
  it('되묻기는 답한 수를, 사내 판정 되물음은 답을 적었는지를 적는다', () => {
    expect(pausedStatus(ask)).toBe('추가 정보 1/2개 답함')
    expect(pausedStatus(needInfo)).toBe('사내 판정 정보 · 답 필요')
    expect(pausedStatus({ ...needInfo, draft: '우리 회원' })).toBe('사내 판정 정보 · 답 작성 중')
  })
})

describe('sortPaused', () => {
  it('최근에 저장한 것부터 놓는다', () => {
    expect(sortPaused([ask, needInfo]).map((r) => r.sessionId)).toEqual(['s2', 's1'])
  })
})
