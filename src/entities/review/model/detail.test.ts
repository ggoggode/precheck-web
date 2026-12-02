import { describe, expect, it } from 'vitest'
import type { LogDetailDto } from '../api/historyApi'
import { evidenceIdsOf, toReviewDetail } from './detail'

const dto: LogDetailDto = {
  id: 2,
  session_id: 's1',
  question: '재위탁 승인해도 되나요?',
  response_type: 'result',
  verdict: '조건부 가능',
  issues: ['재위탁'],
  internal_enabled: true,
  created_at: '2026-11-13T00:02:38',
  counterparty_name: 'B고객센터',
  slots: {
    our_role: '위탁자',
    counterparty_name: 'B고객센터',
    data_items: ['상담 녹취', '주문 정보'],
    storage_location: 'unknown',
    collection_channel: null,
    new_slot: '새 값',
  },
  classification: { issues: ['재위탁'], obligations: ['재수탁자 관리·감독'] },
  lookups: [],
  response: {
    type: 'result',
    per_issue: [
      {
        issue: '재위탁',
        verdict: '조건부 가능',
        reason: '사전 서면 동의가 필요하다.',
        internal: { '계약상 재위탁': '사전 서면 동의', '보관 위치': '국내' },
        evidence_ids: ['PIPA-26-6'],
      },
    ],
    actions: [{ step: 1, text: '서면 동의 회신', evidence_ids: ['PIPA-26-6'] }],
    documents: { reply: '회신문', vendor_reply: null, policy_revision: '개정 문구' },
    branches: [],
    warnings: [],
  },
}

describe('toReviewDetail', () => {
  const detail = toReviewDetail(dto)

  it('판정에 쓴 조건을 정해진 순서와 이름으로 바꾸고, 빈 값은 빼고, 모르는 슬롯은 뒤에 붙인다', () => {
    expect(detail.inputs).toEqual([
      { label: '우리 회사 역할', value: '위탁자' },
      { label: '상대 업체', value: 'B고객센터' },
      { label: '처리 항목', value: '상담 녹취, 주문 정보' },
      { label: '보관 위치', value: '확인되지 않음' },
      { label: 'new_slot', value: '새 값' },
    ])
  })

  it('쟁점마다 판정, 이유, 사내 현황, 근거를 옮긴다', () => {
    expect(detail.issues).toEqual([
      {
        issue: '재위탁',
        verdict: '조건부 가능',
        reason: '사전 서면 동의가 필요하다.',
        internal: [
          { label: '계약상 재위탁', value: '사전 서면 동의' },
          { label: '보관 위치', value: '국내' },
        ],
        evidenceIds: ['PIPA-26-6'],
      },
    ])
  })

  it('해야 할 일과 의무를 옮긴다', () => {
    expect(detail.actions).toEqual([{ step: 1, text: '서면 동의 회신', evidenceIds: ['PIPA-26-6'] }])
    expect(detail.obligations).toEqual(['재수탁자 관리·감독'])
  })

  it('내용이 있는 문서만 정해진 순서로 낸다', () => {
    expect(detail.documents.map((d) => [d.kind, d.title])).toEqual([
      ['reply', '내부 회신문'],
      ['policy_revision', '처리방침 개정 문구'],
    ])
  })

  it('되물은 기록은 판정 내용 없이 질문만 남는다', () => {
    const asked = toReviewDetail({
      ...dto,
      response_type: 'need_info',
      verdict: null,
      need_info_question: '업체명을 다시 확인해 주세요.',
      response: { type: 'need_info', question: '업체명을 다시 확인해 주세요.', missing: ['counterparty_name'] },
    })
    expect(asked.entry.outcome).toEqual({ kind: 'need-info', question: '업체명을 다시 확인해 주세요.' })
    expect([asked.issues, asked.actions, asked.documents, asked.warnings]).toEqual([[], [], [], []])
    expect(asked.missing).toEqual(['상대 업체'])
  })

  it('확인하지 못한 조건의 이름을 화면 글로 바꾼다. 2번 이름과 3번 이름이 같은 뜻이면 한 번만, 모르는 이름은 그대로 둔다', () => {
    const undetermined = toReviewDetail({ ...dto, response: { ...dto.response, missing: ['data_origin', 'data_source', 'storage_location', '담당자 검토'] } })
    expect(undetermined.missing).toEqual(['정보 출처', '보관 위치', '담당자 검토'])
  })

  it('회신문에 조건 이름만 적힌 줄은 화면 글로 바꾸고, 다른 줄은 그대로 둔다', () => {
    const text = '■ 확인 필요 항목\n- storage_location\n- counterparty_name\n- 담당자 검토\n- new_slot\n1. storage_location 확인'
    const [reply] = toReviewDetail({ ...dto, response: { ...dto.response, documents: { reply: text } } }).documents
    expect(reply.text).toBe('■ 확인 필요 항목\n- 보관 위치\n- 상대 업체\n- 담당자 검토\n- new_slot\n1. storage_location 확인')
  })
})

describe('회신문', () => {
  it('근거 id를 법 이름과 조·항으로 바꾸고, 이름이 이미 적힌 근거 목록 줄에서는 id만 뺀다', () => {
    const text = ['1. 계약으로 차단 (근거: PIPA:26:1@v2023-09-15, ICNA-50-1)', '■ 근거', '- PIPA:26:1@v2023-09-15 개인정보 보호법 제26조 제1항 [의무]', '- GUIDE_UNIFIED:p12@v2025-07 개인정보 처리 통합 안내서 [권고]'].join('\n')
    const [reply] = toReviewDetail({ ...dto, response: { ...dto.response, documents: { reply: text } } }).documents
    expect(reply.text).toBe(
      ['1. 계약으로 차단 (근거: 개인정보 보호법 제26조 제1항, 정보통신망법 제50조 제1항)', '■ 근거', '- 개인정보 보호법 제26조 제1항 [의무]', '- 개인정보 처리 통합 안내서 [권고]'].join('\n'),
    )
  })
})

describe('evidenceIdsOf', () => {
  it('쟁점과 해야 할 일의 근거를 순서대로 한 번씩 모은다', () => {
    const detail = toReviewDetail({
      ...dto,
      response: {
        ...dto.response,
        per_issue: [{ issue: '위탁', verdict: '가능', reason: '', evidence_ids: ['A', 'B'] }],
        actions: [{ step: 1, text: '할 일', evidence_ids: ['B', 'C'] }],
      },
    })
    expect(evidenceIdsOf(detail)).toEqual(['A', 'B', 'C'])
  })
})
