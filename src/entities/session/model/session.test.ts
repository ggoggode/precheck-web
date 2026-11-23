import { describe, expect, it } from 'vitest'
import type { QuestionStepDto, SlotsDto, ValidatedStepDto } from '../api/sessionApi'
import { toAnswerPayload, toSessionStep, withExtraInfo } from './session'

const slots: SlotsDto = {
  issue_type: ['제공/위탁'],
  data_origin: 'our_member',
  counterparty: 'unknown',
  counterparty_use: null,
  purpose: null,
  data_items: null,
  storage: null,
  counterparty_name: null,
  sub_vendor_name: null,
  storage_location: null,
  ai_training: null,
  purpose_detail: null,
  counterparty_relation: null,
  law_area: ['pipa'],
}

const asking: QuestionStepDto = {
  session_id: 's1',
  type: 'question',
  slots,
  questions: [
    { slot: 'counterparty_use', text: '맡긴 일만 하나요?', options: [{ value: 'delegated_only', label: '맡긴 일만 함' }] },
    { slot: 'counterparty_name', text: '업체 이름은?', input: 'text', placeholder: '예: B고객센터' },
  ],
}

const validated: ValidatedStepDto = { session_id: 's1', type: 'validated', slots, labeled: [] }

describe('toSessionStep', () => {
  it('되묻기면 파악한 조건과 질문으로 나눈다. 물을 슬롯은 파악한 조건에서 뺀다', () => {
    const step = toSessionStep(asking)
    expect(step.kind).toBe('ask')
    if (step.kind !== 'ask') return
    expect(step.known).toEqual([
      { slot: 'issue_type', label: '처리 유형', value: '제공/위탁' },
      { slot: 'data_origin', label: '정보 출처', value: '우리 회원 정보' },
      { slot: 'counterparty', label: '넘기는 상대', value: '모름' },
      { slot: 'law_area', label: '관련 법', value: '개인정보 보호법' },
    ])
    expect(step.questions[0]).toMatchObject({ label: '상대의 이용 방식', choices: [{ value: 'delegated_only', label: '맡긴 일만 함' }] })
    expect(step.questions[1]).toMatchObject({ label: '상대 업체', choices: null, placeholder: '예: B고객센터' })
  })

  it('action 판정이 있으면 판정, 쟁점, 해야 할 일(순서대로)을 옮긴다', () => {
    const step = toSessionStep({
      ...validated,
      labeled: [{ chunk_id: 'a', text: '', source_type: 'law', source_title: '법', status: 'current' }],
      verdict: {
        type: 'result',
        verdict: '조건부 가능',
        per_issue: [{ issue: '제3자 제공', verdict: '조건부 가능', reason: '동의가 필요하다' }, { issue: '위탁', verdict: '가능' }],
        actions: [
          { step: 2, text: '계약에 제공 조항 추가' },
          { step: 1, text: '별도 동의 받기' },
        ],
      },
    })
    expect(step).toEqual({
      kind: 'judged',
      sessionId: 's1',
      verdict: '조건부 가능',
      issues: [
        { issue: '제3자 제공', verdict: '조건부 가능', reason: '동의가 필요하다' },
        { issue: '위탁', verdict: '가능', reason: '' },
      ],
      actions: ['별도 동의 받기', '계약에 제공 조항 추가'],
      evidenceCount: 1,
    })
  })

  it('action이 되물었으면 질문 문장을 옮긴다', () => {
    const step = toSessionStep({ ...validated, verdict: { type: 'need_info', missing: ['counterparty_name'], question: '업체 이름을 알려 주세요' } })
    expect(step).toEqual({ kind: 'need-info', sessionId: 's1', question: '업체 이름을 알려 주세요', missing: ['counterparty_name'] })
  })

  it('action 연동이 꺼져 판정이 없으면 생략으로 본다', () => {
    expect(toSessionStep({ ...validated, review_status: 'skipped' })).toEqual({ kind: 'skipped', sessionId: 's1', evidenceCount: 0 })
  })
})

describe('toAnswerPayload', () => {
  const step = toSessionStep(asking)
  const questions = step.kind === 'ask' ? step.questions : []

  it('고르지 않은 보기는 unknown, 비운 글은 빈 문자열로 보낸다', () => {
    expect(toAnswerPayload(questions, { counterparty_name: '  ' })).toEqual({ counterparty_use: 'unknown', counterparty_name: '' })
    expect(toAnswerPayload(questions, { counterparty_use: 'delegated_only', counterparty_name: ' B고객센터 ' })).toEqual({
      counterparty_use: 'delegated_only',
      counterparty_name: 'B고객센터',
    })
  })

  it('건너뛰면 고른 답이 있어도 모두 모른다고 보낸다', () => {
    expect(toAnswerPayload(questions, { counterparty_use: 'delegated_only' }, true)).toEqual({ counterparty_use: 'unknown', counterparty_name: '' })
  })
})

describe('withExtraInfo', () => {
  it('추가 정보를 질문 뒤에 붙이고, 비어 있으면 질문만 남긴다', () => {
    expect(withExtraInfo('제휴사에 넘겨도 되나요?', ' B고객센터예요 ')).toBe('제휴사에 넘겨도 되나요?\n추가 정보: B고객센터예요')
    expect(withExtraInfo('제휴사에 넘겨도 되나요? ', '')).toBe('제휴사에 넘겨도 되나요?')
  })
})
