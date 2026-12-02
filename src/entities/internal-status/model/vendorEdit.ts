import { josa } from '@/shared/lib/josa'
import { parseServerDate } from '@/shared/lib/date'
import type { ContractBody, InternalChangeDto, SubcontractorCreateBody, SubcontractorPatchBody, VendorCreateBody, VendorPatchBody } from '../api/internalApi'
import type { Subcontractor, Vendor } from './internal'

// 고를 수 있는 값과 길이 제한은 action의 /internal 수정 API와 같다. 서버가 바꾸면 같이 바꾼다
export const RE_ENTRUSTMENT_OPTIONS = ['허용', '사전 서면 동의', '금지'] as const
export type ReEntrustment = (typeof RE_ENTRUSTMENT_OPTIONS)[number]
export const STORAGE_OPTIONS = ['국내', '해외'] as const
export type StorageLocation = (typeof STORAGE_OPTIONS)[number]
export const VENDOR_STATUS_OPTIONS = ['등록', '미등록', '종료'] as const
export type VendorStatus = (typeof VENDOR_STATUS_OPTIONS)[number]

/** 판정에서 무슨 뜻인지. 고르는 칸 아래에 보여준다 */
export const RE_ENTRUSTMENT_HINT: Record<ReEntrustment, string> = {
  허용: '수탁사가 다른 업체에 다시 맡겨도 돼요. 재위탁 요청은 가능으로 판정해요.',
  '사전 서면 동의': '우리 회사가 서면으로 동의해야 해요. 재위탁 요청은 조건부 가능으로 판정해요.',
  금지: '다른 업체에 다시 맡길 수 없어요. 재위탁 요청은 불가로 판정해요.',
}

export const VENDOR_STATUS_HINT: Record<VendorStatus, string> = {
  등록: '위탁 계약을 맺은 수탁사예요.',
  미등록: '계약 전이거나 검토 중인 업체예요. 위탁은 계약을 맺은 뒤에 가능하다고 판정해요.',
  종료: '거래가 끝난 업체예요. 지난 검토 기록이 남아 있어 지우지 않고 종료로 보관해요.',
}

const NAME_MAX = 100
const SERVICE_MAX = 50
const SUB_SERVICE_MAX = 100
const ITEM_MAX = 50
const ITEMS_MAX = 30
const CLAUSE_MAX = 50

function oneOf<T extends string>(options: readonly T[], value: string | null, fallback: T): T {
  return (options as readonly string[]).includes(value ?? '') ? (value as T) : fallback
}

/** 서버가 이름을 비교하는 방식과 같다 (공백·대소문자 무시) */
export function sameName(a: string, b: string): boolean {
  const norm = (value: string) => value.trim().replace(/ /g, '').toLowerCase()
  return norm(a) === norm(b)
}

/** "이름, 연락처" 처럼 쉼표나 줄바꿈으로 적은 항목을 나눈다. 빈 값과 중복은 뺀다 */
export function parseItems(text: string): string[] {
  const out: string[] = []
  for (const part of text.split(/[,\n]/)) {
    const item = part.trim()
    if (item && !out.includes(item)) out.push(item)
  }
  return out
}

// ---------- 수탁사 ----------
export interface VendorDraft {
  name: string
  service: string
  /** 쉼표로 구분해 적는다 */
  dataItems: string
  storageLocation: StorageLocation
  status: VendorStatus
  /** 계약 조건을 적었는지. 꺼져 있으면 아래 네 값은 쓰지 않는다 */
  hasContract: boolean
  reEntrustment: ReEntrustment
  overseasTransfer: boolean
  aiTraining: boolean
  clauseRef: string
  disclosed: boolean
}

export type VendorDraftErrors = Partial<Record<'name' | 'service' | 'dataItems' | 'clauseRef' | 'contract', string>>

export const EMPTY_VENDOR_DRAFT: VendorDraft = {
  name: '',
  service: '',
  dataItems: '',
  storageLocation: '국내',
  status: '등록',
  hasContract: true,
  reEntrustment: '사전 서면 동의',
  overseasTransfer: false,
  aiTraining: false,
  clauseRef: '',
  disclosed: false,
}

export function hasContract(vendor: Vendor): boolean {
  return vendor.reEntrustment !== null
}

/** 지금 값으로 수정 칸을 채운다 */
export function toVendorDraft(vendor: Vendor): VendorDraft {
  return {
    name: vendor.name,
    service: vendor.service,
    dataItems: vendor.dataItems.join(', '),
    storageLocation: oneOf(STORAGE_OPTIONS, vendor.storageLocation, '국내'),
    status: oneOf(VENDOR_STATUS_OPTIONS, vendor.status, '미등록'),
    hasContract: hasContract(vendor),
    reEntrustment: oneOf(RE_ENTRUSTMENT_OPTIONS, vendor.reEntrustment, '사전 서면 동의'),
    overseasTransfer: vendor.overseasTransfer === 'allowed',
    aiTraining: vendor.aiTraining === 'allowed',
    clauseRef: vendor.clauseRef ?? '',
    disclosed: vendor.disclosed,
  }
}

function itemsError(text: string): string | null {
  const items = parseItems(text)
  if (items.length > ITEMS_MAX) return `처리 항목은 ${ITEMS_MAX}개까지 적을 수 있어요.`
  if (items.some((item) => item.length > ITEM_MAX)) return `처리 항목은 하나에 ${ITEM_MAX}자까지 적을 수 있어요.`
  return null
}

function requiredText(label: string, value: string, max: number): string | null {
  const text = value.trim()
  if (!text) return `${josa(label, '을/를')} 적어 주세요.`
  if (text.length > max) return `${label}은(는) ${max}자까지 적을 수 있어요.`
  return null
}

/**
 * 수탁사 입력을 검사한다. 문제가 없으면 빈 객체.
 * existingNames: 새로 추가할 때 겹치면 안 되는 이름들. 수정할 때는 이름을 바꿀 수 없으므로 빈 배열을 넘긴다.
 * hadContract: 이미 계약 조건이 있는 업체인지. 있던 계약 조건은 지울 수 없다.
 */
export function validateVendorDraft(draft: VendorDraft, existingNames: readonly string[], hadContract = false): VendorDraftErrors {
  const errors: VendorDraftErrors = {}
  const name = requiredText('업체 이름', draft.name, NAME_MAX)
  if (name) errors.name = name
  else if (existingNames.some((other) => sameName(other, draft.name))) errors.name = '이미 등록된 수탁사예요.'
  const service = requiredText('맡긴 업무', draft.service, SERVICE_MAX)
  if (service) errors.service = service
  const items = itemsError(draft.dataItems)
  if (items) errors.dataItems = items
  if (draft.hasContract && draft.clauseRef.trim().length > CLAUSE_MAX) errors.clauseRef = `계약 조항은 ${CLAUSE_MAX}자까지 적을 수 있어요.`
  if (!draft.hasContract && hadContract) errors.contract = '이미 등록된 계약 조건은 지울 수 없어요. 거래가 끝났다면 상태를 종료로 바꿔 주세요.'
  else if (!draft.hasContract && draft.status === '등록') errors.contract = '등록 상태인 수탁사는 계약 조건이 필요해요. 아직 계약 전이라면 상태를 미등록으로 선택해 주세요.'
  return errors
}

function contractBody(draft: VendorDraft): ContractBody {
  return {
    re_entrustment: draft.reEntrustment,
    overseas_transfer_allowed: draft.overseasTransfer,
    ai_training_allowed: draft.aiTraining,
    clause_ref: draft.clauseRef.trim() || null,
  }
}

export function vendorCreateBody(draft: VendorDraft): VendorCreateBody {
  return {
    name: draft.name.trim(),
    service: draft.service.trim(),
    data_items: parseItems(draft.dataItems),
    storage_location: draft.storageLocation,
    status: draft.status,
    disclosed: draft.disclosed,
    ...(draft.hasContract ? { contract: contractBody(draft) } : {}),
  }
}

/** 바뀐 값만 담은 수정 요청. 바뀐 것이 없으면 빈 객체 */
export function vendorPatchBody(vendor: Vendor, draft: VendorDraft): VendorPatchBody {
  const before = toVendorDraft(vendor)
  const body: VendorPatchBody = {}
  if (draft.service.trim() !== vendor.service) body.service = draft.service.trim()
  const items = parseItems(draft.dataItems)
  if (items.join('\n') !== vendor.dataItems.join('\n')) body.data_items = items
  if (draft.storageLocation !== vendor.storageLocation) body.storage_location = draft.storageLocation
  if (draft.status !== vendor.status) body.status = draft.status
  if (draft.disclosed !== vendor.disclosed) body.disclosed = draft.disclosed
  if (draft.hasContract) {
    const contractChanged =
      !before.hasContract ||
      draft.reEntrustment !== vendor.reEntrustment ||
      draft.overseasTransfer !== before.overseasTransfer ||
      draft.aiTraining !== before.aiTraining ||
      (draft.clauseRef.trim() || null) !== vendor.clauseRef
    // 계약 조건은 네 값을 한꺼번에 보낸다
    if (contractChanged) body.contract = contractBody(draft)
  }
  return body
}

// ---------- 재수탁사 ----------
export interface SubcontractorDraft {
  name: string
  service: string
  storageLocation: StorageLocation
  /** "YYYY-MM-DD". 비우면 동의 전 */
  consentedAt: string
  disclosed: boolean
}

export type SubcontractorDraftErrors = Partial<Record<'name' | 'service' | 'consentedAt', string>>

export const EMPTY_SUBCONTRACTOR_DRAFT: SubcontractorDraft = { name: '', service: '', storageLocation: '국내', consentedAt: '', disclosed: false }

export function toSubcontractorDraft(sub: Subcontractor): SubcontractorDraft {
  return {
    name: sub.name,
    service: sub.service,
    storageLocation: oneOf(STORAGE_OPTIONS, sub.storageLocation, '국내'),
    consentedAt: sub.consentedAt ?? '',
    disclosed: sub.disclosed,
  }
}

function isDateText(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false
  const date = new Date(`${value}T00:00:00Z`)
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value
}

/** existingNames: 같은 수탁사 밑에서 겹치면 안 되는 이름들. 수정할 때는 빈 배열 */
export function validateSubcontractorDraft(draft: SubcontractorDraft, existingNames: readonly string[]): SubcontractorDraftErrors {
  const errors: SubcontractorDraftErrors = {}
  const name = requiredText('업체 이름', draft.name, NAME_MAX)
  if (name) errors.name = name
  else if (existingNames.some((other) => sameName(other, draft.name))) errors.name = '이 수탁사에 이미 등록된 재수탁사예요.'
  const service = requiredText('맡긴 업무', draft.service, SUB_SERVICE_MAX)
  if (service) errors.service = service
  if (draft.consentedAt && !isDateText(draft.consentedAt)) errors.consentedAt = '날짜는 2026-01-31처럼 적어 주세요.'
  return errors
}

export function subcontractorCreateBody(draft: SubcontractorDraft): SubcontractorCreateBody {
  return {
    name: draft.name.trim(),
    service: draft.service.trim(),
    storage_location: draft.storageLocation,
    consented_at: draft.consentedAt || null,
    disclosed: draft.disclosed,
  }
}

/** 바뀐 값만 담은 수정 요청. 동의일을 비웠으면 null을 보낸다 */
export function subcontractorPatchBody(sub: Subcontractor, draft: SubcontractorDraft): SubcontractorPatchBody {
  const body: SubcontractorPatchBody = {}
  if (draft.service.trim() !== sub.service) body.service = draft.service.trim()
  if (draft.storageLocation !== sub.storageLocation) body.storage_location = draft.storageLocation
  if ((draft.consentedAt || null) !== sub.consentedAt) body.consented_at = draft.consentedAt || null
  if (draft.disclosed !== sub.disclosed) body.disclosed = draft.disclosed
  return body
}

// ---------- 변경 이력 ----------
export const CHANGE_ACTIONS = ['추가', '수정', '삭제'] as const
export type ChangeAction = (typeof CHANGE_ACTIONS)[number]

export interface InternalChange {
  id: number
  /** "수탁사" / "재수탁사" */
  targetType: string
  targetName: string
  /** 대상이 속한 수탁사 (수탁사면 자기 이름) */
  vendorName: string
  action: ChangeAction
  items: { field: string; before: string | null; after: string | null }[]
  /** 바꾼 사람. 이름이 없으면 사번, 그것도 없으면 "알 수 없음" */
  actor: string
  at: Date
}

export function toInternalChange(dto: InternalChangeDto): InternalChange {
  return {
    id: dto.id,
    targetType: dto.target_type,
    targetName: dto.target_name,
    vendorName: dto.vendor_name,
    action: oneOf(CHANGE_ACTIONS, dto.action, '수정'),
    items: dto.changes,
    actor: dto.actor_name || dto.actor_id || '알 수 없음',
    at: parseServerDate(dto.created_at),
  }
}
