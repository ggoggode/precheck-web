import type { ConsentChannelDto, PartnerDto, SubcontractorDto, VendorDto } from '../api/internalApi'

/** 계약 조건 하나: 허용/불가/모름 */
export type Permission = 'allowed' | 'denied' | 'unknown'

export const PERMISSION_LABEL: Record<Permission, string> = {
  allowed: '허용',
  denied: '불가',
  unknown: '계약 정보 없음',
}

export interface Vendor {
  name: string
  service: string
  status: string
  storageLocation: string | null
  reEntrustment: string | null
  overseasTransfer: Permission
  aiTraining: Permission
  subcontractors: string[]
  /** 맡긴 개인정보 항목 */
  dataItems: string[]
  /** 계약서 조항 번호. 없으면 null */
  clauseRef: string | null
  /** 처리방침에 수탁자로 공개됐는지 */
  disclosed: boolean
  subcontractorDetails: Subcontractor[]
}

export interface Subcontractor {
  name: string
  service: string
  storageLocation: string
  /** 위탁자(당사) 동의일 "YYYY-MM-DD". 동의 전이면 null */
  consentedAt: string | null
  /** 처리방침에 재수탁자로 공개됐는지 */
  disclosed: boolean
}

export interface Partner {
  name: string
  providedItems: string[]
  purposes: string[]
}

export interface ConsentChannel {
  channel: string
  consented: boolean
  marketingChannels: string[]
  thirdPartyPurposes: string[]
  customerCount: number | null
  since: string | null
}

function toPermission(value: boolean | null): Permission {
  if (value === null) return 'unknown'
  return value ? 'allowed' : 'denied'
}

export function toSubcontractor(dto: SubcontractorDto): Subcontractor {
  return { name: dto.name, service: dto.service, storageLocation: dto.storage_location, consentedAt: dto.consented_at, disclosed: dto.disclosed }
}

export function toVendor(dto: VendorDto): Vendor {
  return {
    name: dto.name,
    service: dto.service,
    status: dto.status,
    storageLocation: dto.storage_location,
    reEntrustment: dto.re_entrustment,
    overseasTransfer: toPermission(dto.overseas_transfer_allowed),
    aiTraining: toPermission(dto.ai_training_allowed),
    subcontractors: dto.subcontractors,
    dataItems: dto.data_items ?? [],
    clauseRef: dto.clause_ref ?? null,
    disclosed: dto.disclosed ?? false,
    subcontractorDetails: (dto.subcontractor_details ?? []).map(toSubcontractor),
  }
}

export function toPartner(dto: PartnerDto): Partner {
  return { name: dto.name, providedItems: dto.provided_items, purposes: dto.provision_purposes }
}

export function toConsentChannel(dto: ConsentChannelDto): ConsentChannel {
  return {
    channel: dto.collection_channel,
    consented: dto.consented,
    marketingChannels: dto.marketing_channels,
    thirdPartyPurposes: dto.third_party_purposes,
    customerCount: dto.customer_count,
    since: dto.consented_since,
  }
}
