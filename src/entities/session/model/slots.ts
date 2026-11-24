import type { SlotsDto } from '../api/sessionApi'

/**
 * 2번의 슬롯 이름. 3번 이력의 슬롯 이름(our_role, data_source 등)과 다르다.
 * 3번 이름은 review 슬라이스의 detail.ts가 맡는다.
 */
export const SLOT_KEYS = [
  'issue_type',
  'data_origin',
  'counterparty',
  'counterparty_name',
  'counterparty_use',
  'counterparty_relation',
  'sub_vendor_name',
  'purpose',
  'purpose_detail',
  'data_items',
  'storage',
  'storage_location',
  'ai_training',
  'law_area',
] as const satisfies readonly (keyof SlotsDto)[]
export type SlotKey = (typeof SLOT_KEYS)[number]

export const SLOT_LABEL: Record<SlotKey, string> = {
  issue_type: '처리 유형',
  data_origin: '정보 출처',
  counterparty: '넘기는 상대',
  counterparty_name: '상대 업체',
  counterparty_use: '상대의 이용 방식',
  counterparty_relation: '상대와의 관계',
  sub_vendor_name: '하위 업체',
  purpose: '이용 목적',
  purpose_detail: '구체적 목적',
  data_items: '정보 항목',
  storage: '보관·학습',
  storage_location: '보관 위치',
  ai_training: 'AI 학습',
  law_area: '관련 법',
}

// 2번 agent/slot_config.py의 보기 문구와 맞춘다. 보기가 없는(글로 받는) 슬롯은 값을 그대로 보여준다
const VALUE_LABEL: Partial<Record<SlotKey, Record<string, string>>> = {
  data_origin: { our_member: '우리 회원 정보', third_party: '타사에서 받은 정보' },
  counterparty: { domestic_vendor: '국내 업체', foreign_vendor: '해외 업체', internal_dept: '사내 부서', none: '안 넘김' },
  counterparty_use: { delegated_only: '맡긴 일만 함', own_use: '자기 용도로도 씀' },
  counterparty_relation: { vendor: '수탁사', sub_vendor: '수탁사의 하위 업체', seller: '입점 판매자', third_party: '제3자' },
  purpose: { service: '서비스 제공', marketing: '마케팅', event: '이벤트·경품', analytics: '통계·분석', legal: '법령 의무' },
  data_items: { general: '이름·연락처 등 일반', sensitive: '민감정보', unique_id: '고유식별정보', financial: '결제·신용정보' },
  storage: { domestic_no_train: '국내 보관·학습 안 함', foreign: '해외 보관', ai_training: 'AI 학습' },
  storage_location: { domestic: '국내', foreign: '해외' },
  ai_training: { yes: '사용함', no: '사용 안 함' },
  law_area: { pipa: '개인정보 보호법', network: '정보통신망법', safety_notice: '안전성 확보조치 고시' },
}

export function isSlotKey(value: string): value is SlotKey {
  return (SLOT_KEYS as readonly string[]).includes(value)
}

/** 슬롯 값을 화면 글로. 아직 모르면 null */
export function slotValueText(key: SlotKey, value: string | string[] | null): string | null {
  if (value === null || value === '') return null
  if (Array.isArray(value)) {
    return value.length > 0 ? value.map((v) => VALUE_LABEL[key]?.[v] ?? v).join(' · ') : null
  }
  if (value === 'unknown') return '모름'
  return VALUE_LABEL[key]?.[value] ?? value
}

/** 슬롯 이름을 화면 글로. 목록에 없는 슬롯이 오면 이름 그대로 */
export function slotLabel(slot: string): string {
  return isSlotKey(slot) ? SLOT_LABEL[slot] : slot
}
