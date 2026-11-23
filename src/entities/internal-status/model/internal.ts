import type { ConsentChannelDto, PartnerDto, VendorDto } from '../api/internalApi'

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
