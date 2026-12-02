import { describe, expect, it } from 'vitest'
import type { Subcontractor, Vendor } from './internal'
import { toVendor } from './internal'
import {
  EMPTY_VENDOR_DRAFT,
  parseItems,
  RE_ENTRUSTMENT_OPTIONS,
  sameName,
  STORAGE_OPTIONS,
  subcontractorCreateBody,
  subcontractorPatchBody,
  toInternalChange,
  toSubcontractorDraft,
  toVendorDraft,
  validateSubcontractorDraft,
  validateVendorDraft,
  VENDOR_STATUS_OPTIONS,
  vendorCreateBody,
  vendorPatchBody,
  type VendorDraft,
} from './vendorEdit'

const VENDOR: Vendor = {
  name: 'B고객센터',
  service: '고객센터',
  status: '등록',
  storageLocation: '국내',
  reEntrustment: '사전 서면 동의',
  overseasTransfer: 'denied',
  aiTraining: 'denied',
  subcontractors: [],
  dataItems: ['이름', '연락처'],
  clauseRef: '제12조',
  disclosed: true,
  subcontractorDetails: [],
}

/** 계약이 없는 미등록 업체 */
const UNSIGNED: Vendor = { ...VENDOR, name: 'G신규문자', status: '미등록', reEntrustment: null, overseasTransfer: 'unknown', aiTraining: 'unknown', clauseRef: null, disclosed: false }

const SUB: Subcontractor = { name: '알파AI', service: '상담 내용 AI 요약', storageLocation: '국내', consentedAt: '2025-03-02', disclosed: true }

describe('toVendor (관리용 값)', () => {
  it('예전 서버처럼 새 값이 없으면 빈 값으로 채운다', () => {
    const vendor = toVendor({ name: 'A', service: 's', status: '등록', storage_location: '국내', re_entrustment: '허용', overseas_transfer_allowed: true, ai_training_allowed: false, subcontractors: ['x'] })
    expect([vendor.dataItems, vendor.clauseRef, vendor.disclosed, vendor.subcontractorDetails]).toEqual([[], null, false, []])
  })

  it('재수탁사 상세를 옮긴다', () => {
    const vendor = toVendor({
      name: 'A', service: 's', status: '등록', storage_location: '국내', re_entrustment: '허용', overseas_transfer_allowed: true, ai_training_allowed: false,
      subcontractors: ['알파AI'], data_items: ['이름'], clause_ref: '제1조', disclosed: true,
      subcontractor_details: [{ name: '알파AI', service: '요약', storage_location: '해외', consented_at: null, disclosed: false }],
    })
    expect(vendor.subcontractorDetails).toEqual([{ name: '알파AI', service: '요약', storageLocation: '해외', consentedAt: null, disclosed: false }])
  })
})

describe('parseItems', () => {
  it('쉼표와 줄바꿈으로 나누고 빈 값·중복을 뺀다', () => {
    expect(parseItems(' 이름, 연락처\n주문 정보 ,, 이름 ')).toEqual(['이름', '연락처', '주문 정보'])
    expect(parseItems('  ')).toEqual([])
  })
})

describe('sameName', () => {
  it('공백과 대소문자를 무시한다', () => {
    expect(sameName('B고객센터', ' b 고객 센터 ')).toBe(true)
    expect(sameName('알파AI', '알파ai')).toBe(true)
    expect(sameName('B고객센터', 'C고객센터')).toBe(false)
  })
})

describe('toVendorDraft', () => {
  it('지금 값을 그대로 칸에 채운다', () => {
    expect(toVendorDraft(VENDOR)).toEqual({
      name: 'B고객센터', service: '고객센터', dataItems: '이름, 연락처', storageLocation: '국내', status: '등록',
      hasContract: true, reEntrustment: '사전 서면 동의', overseasTransfer: false, aiTraining: false, clauseRef: '제12조', disclosed: true,
    })
  })

  it('계약이 없으면 계약 칸을 끈다', () => {
    expect(toVendorDraft(UNSIGNED).hasContract).toBe(false)
  })
})

describe('validateVendorDraft', () => {
  const draft: VendorDraft = { ...EMPTY_VENDOR_DRAFT, name: 'L설문', service: '설문' }

  it('문제가 없으면 빈 객체', () => {
    expect(validateVendorDraft(draft, ['B고객센터'])).toEqual({})
  })

  it('이름·업무가 비었거나 길면 막는다', () => {
    for (const value of ['', '   ']) {
      expect(validateVendorDraft({ ...draft, name: value }, [])).toHaveProperty('name')
      expect(validateVendorDraft({ ...draft, service: value }, [])).toHaveProperty('service')
    }
    expect(validateVendorDraft({ ...draft, name: '가'.repeat(101) }, [])).toHaveProperty('name')
    expect(validateVendorDraft({ ...draft, name: '가'.repeat(100) }, [])).not.toHaveProperty('name')
    expect(validateVendorDraft({ ...draft, service: '가'.repeat(51) }, [])).toHaveProperty('service')
    expect(validateVendorDraft({ ...draft, service: '가'.repeat(50) }, [])).not.toHaveProperty('service')
  })

  it.each(['B고객센터', 'b고객센터', ' B 고객센터 '])('이미 있는 이름은 공백·대소문자와 무관하게 막는다: "%s"', (name) => {
    expect(validateVendorDraft({ ...draft, name }, ['A고객센터', 'B고객센터']).name).toBe('이미 등록된 수탁사예요.')
  })

  it('처리 항목은 하나에 50자, 30개까지', () => {
    expect(validateVendorDraft({ ...draft, dataItems: '가'.repeat(51) }, [])).toHaveProperty('dataItems')
    expect(validateVendorDraft({ ...draft, dataItems: Array.from({ length: 31 }, (_, i) => `항목${i}`).join(',') }, [])).toHaveProperty('dataItems')
    expect(validateVendorDraft({ ...draft, dataItems: Array.from({ length: 30 }, (_, i) => `항목${i}`).join(',') }, [])).not.toHaveProperty('dataItems')
  })

  it('상태 × 계약 유무 × 원래 계약 유무의 모든 조합에서 계약 규칙을 지킨다', () => {
    for (const status of VENDOR_STATUS_OPTIONS)
      for (const hasContract of [true, false])
        for (const hadContract of [true, false]) {
          const errors = validateVendorDraft({ ...draft, status, hasContract }, [], hadContract)
          // 계약을 적었으면 항상 통과. 안 적었으면 원래 있던 계약을 지우는 것이거나 등록 상태일 때 막는다
          const blocked = !hasContract && (hadContract || status === '등록')
          expect('contract' in errors, `${status} / 계약 ${hasContract} / 원래 ${hadContract}`).toBe(blocked)
        }
  })

  it('계약 조항이 길면 막되, 계약을 안 적었으면 보지 않는다', () => {
    const long = '가'.repeat(51)
    expect(validateVendorDraft({ ...draft, clauseRef: long }, [])).toHaveProperty('clauseRef')
    expect(validateVendorDraft({ ...draft, status: '미등록', hasContract: false, clauseRef: long }, [])).toEqual({})
  })
})

describe('vendorCreateBody', () => {
  it('계약을 적었으면 계약 조건을 함께 보낸다', () => {
    expect(vendorCreateBody({ ...EMPTY_VENDOR_DRAFT, name: ' L설문 ', service: ' 설문 ', dataItems: '이메일, 이름', clauseRef: ' 제3조 ', disclosed: true })).toEqual({
      name: 'L설문', service: '설문', data_items: ['이메일', '이름'], storage_location: '국내', status: '등록', disclosed: true,
      contract: { re_entrustment: '사전 서면 동의', overseas_transfer_allowed: false, ai_training_allowed: false, clause_ref: '제3조' },
    })
  })

  it('계약을 안 적었으면 계약 조건을 보내지 않는다', () => {
    expect(vendorCreateBody({ ...EMPTY_VENDOR_DRAFT, name: 'L', service: 's', status: '미등록', hasContract: false })).not.toHaveProperty('contract')
  })
})

describe('vendorPatchBody', () => {
  it('아무것도 안 바꾸면 빈 객체 (계약이 있는 업체, 없는 업체 모두)', () => {
    expect(vendorPatchBody(VENDOR, toVendorDraft(VENDOR))).toEqual({})
    expect(vendorPatchBody(UNSIGNED, toVendorDraft(UNSIGNED))).toEqual({})
  })

  it('앞뒤 공백이나 항목 사이 띄어쓰기만 다르면 바뀐 것으로 보지 않는다', () => {
    expect(vendorPatchBody(VENDOR, { ...toVendorDraft(VENDOR), service: ' 고객센터 ', dataItems: '이름,연락처 ', clauseRef: ' 제12조 ' })).toEqual({})
  })

  it('칸 하나를 바꾸면 그 값만 보낸다', () => {
    const base = toVendorDraft(VENDOR)
    expect(vendorPatchBody(VENDOR, { ...base, service: '고객 상담' })).toEqual({ service: '고객 상담' })
    expect(vendorPatchBody(VENDOR, { ...base, dataItems: '이름' })).toEqual({ data_items: ['이름'] })
    expect(vendorPatchBody(VENDOR, { ...base, dataItems: '연락처, 이름' })).toEqual({ data_items: ['연락처', '이름'] })
    expect(vendorPatchBody(VENDOR, { ...base, disclosed: false })).toEqual({ disclosed: false })
    for (const storageLocation of STORAGE_OPTIONS) {
      expect(vendorPatchBody(VENDOR, { ...base, storageLocation })).toEqual(storageLocation === '국내' ? {} : { storage_location: storageLocation })
    }
    for (const status of VENDOR_STATUS_OPTIONS) {
      expect(vendorPatchBody(VENDOR, { ...base, status })).toEqual(status === '등록' ? {} : { status })
    }
  })

  it('계약 조건은 하나만 바꿔도 네 값을 함께 보낸다 (재위탁 × 국외 이전 × AI 학습의 모든 조합)', () => {
    const base = toVendorDraft(VENDOR)
    for (const reEntrustment of RE_ENTRUSTMENT_OPTIONS)
      for (const overseasTransfer of [true, false])
        for (const aiTraining of [true, false]) {
          const body = vendorPatchBody(VENDOR, { ...base, reEntrustment, overseasTransfer, aiTraining })
          const same = reEntrustment === '사전 서면 동의' && !overseasTransfer && !aiTraining
          expect(body).toEqual(same ? {} : { contract: { re_entrustment: reEntrustment, overseas_transfer_allowed: overseasTransfer, ai_training_allowed: aiTraining, clause_ref: '제12조' } })
        }
  })

  it('계약 조항을 비우면 null로 보낸다', () => {
    expect(vendorPatchBody(VENDOR, { ...toVendorDraft(VENDOR), clauseRef: '  ' }).contract?.clause_ref).toBeNull()
  })

  it('계약이 없던 업체에 계약을 적으면 계약 조건을 보낸다', () => {
    const body = vendorPatchBody(UNSIGNED, { ...toVendorDraft(UNSIGNED), hasContract: true, status: '등록' })
    expect(body).toEqual({ status: '등록', contract: { re_entrustment: '사전 서면 동의', overseas_transfer_allowed: false, ai_training_allowed: false, clause_ref: null } })
  })
})

describe('재수탁사', () => {
  const draft = toSubcontractorDraft(SUB)

  it('지금 값을 칸에 채운다. 동의 전이면 날짜 칸이 빈다', () => {
    expect(draft).toEqual({ name: '알파AI', service: '상담 내용 AI 요약', storageLocation: '국내', consentedAt: '2025-03-02', disclosed: true })
    expect(toSubcontractorDraft({ ...SUB, consentedAt: null }).consentedAt).toBe('')
  })

  it('이름·업무·날짜를 검사한다', () => {
    expect(validateSubcontractorDraft(draft, [])).toEqual({})
    expect(validateSubcontractorDraft({ ...draft, name: ' ' }, [])).toHaveProperty('name')
    expect(validateSubcontractorDraft({ ...draft, service: '' }, [])).toHaveProperty('service')
    expect(validateSubcontractorDraft({ ...draft, service: '가'.repeat(101) }, [])).toHaveProperty('service')
    expect(validateSubcontractorDraft({ ...draft, name: '알파 ai' }, ['알파AI']).name).toBe('이 수탁사에 이미 등록된 재수탁사예요.')
    expect(validateSubcontractorDraft({ ...draft, consentedAt: '' }, [])).toEqual({})
    for (const consentedAt of ['2025-3-2', '20250302', '2025-02-30', '2025-13-01', '어제']) {
      expect(validateSubcontractorDraft({ ...draft, consentedAt }, []), consentedAt).toHaveProperty('consentedAt')
    }
  })

  it('추가 요청: 날짜가 비면 null', () => {
    expect(subcontractorCreateBody({ ...draft, name: ' 베타AI ', consentedAt: '' })).toEqual({ name: '베타AI', service: '상담 내용 AI 요약', storage_location: '국내', consented_at: null, disclosed: true })
  })

  it('수정 요청: 바뀐 값만 보내고, 동의일을 비우면 null을 보낸다', () => {
    expect(subcontractorPatchBody(SUB, draft)).toEqual({})
    expect(subcontractorPatchBody(SUB, { ...draft, service: ' 상담 내용 AI 요약 ' })).toEqual({})
    expect(subcontractorPatchBody(SUB, { ...draft, storageLocation: '해외' })).toEqual({ storage_location: '해외' })
    expect(subcontractorPatchBody(SUB, { ...draft, consentedAt: '' })).toEqual({ consented_at: null })
    expect(subcontractorPatchBody({ ...SUB, consentedAt: null }, { ...draft, consentedAt: '' })).toEqual({})
    expect(subcontractorPatchBody(SUB, { ...draft, consentedAt: '2026-11-29', disclosed: false })).toEqual({ consented_at: '2026-11-29', disclosed: false })
  })
})

describe('toInternalChange', () => {
  const dto = {
    id: 3, target_type: '수탁사', target_name: 'B고객센터', vendor_name: 'B고객센터', action: '수정',
    changes: [{ field: '계약상 재위탁', before: '사전 서면 동의', after: '금지' }], actor_id: 'KK1001', actor_name: '김보안', created_at: '2026-11-29T01:02:03',
  }

  it('서버 응답을 화면용으로 바꾼다', () => {
    const change = toInternalChange(dto)
    expect(change).toMatchObject({ id: 3, targetType: '수탁사', targetName: 'B고객센터', vendorName: 'B고객센터', action: '수정', actor: '김보안' })
    expect(change.items).toEqual([{ field: '계약상 재위탁', before: '사전 서면 동의', after: '금지' }])
    expect(Number.isNaN(change.at.getTime())).toBe(false)
  })

  it('이름이 없으면 사번을, 둘 다 없으면 "알 수 없음"을 보여준다', () => {
    expect(toInternalChange({ ...dto, actor_name: '' }).actor).toBe('KK1001')
    expect(toInternalChange({ ...dto, actor_name: '', actor_id: null }).actor).toBe('알 수 없음')
  })

  it('모르는 동작은 수정으로 본다', () => {
    expect(toInternalChange({ ...dto, action: '이동' }).action).toBe('수정')
  })
})
