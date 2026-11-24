import { getJson } from '@/shared/api/http'
import { env } from '@/shared/config/env'

/** GET /internal/vendors 한 줄. 3번이 주는 모양 그대로 */
export interface VendorDto {
  name: string
  service: string
  /** "등록" 등 */
  status: string
  storage_location: string | null
  /** 계약상 재위탁: "허용", "사전 서면 동의", "금지" 등. 계약이 없으면 null */
  re_entrustment: string | null
  overseas_transfer_allowed: boolean | null
  ai_training_allowed: boolean | null
  subcontractors: string[]
}

/** GET /internal/partners 한 줄 */
export interface PartnerDto {
  name: string
  provided_items: string[]
  provision_purposes: string[]
}

/** GET /internal/consents 의 수집 경로 하나 */
export interface ConsentChannelDto {
  collection_channel: string
  consented: boolean
  marketing_channels: string[]
  third_party_purposes: string[]
  customer_count: number | null
  consented_since: string | null
}

export interface ConsentStatusDto {
  channels: ConsentChannelDto[]
}

export function fetchVendors(signal?: AbortSignal): Promise<VendorDto[]> {
  return getJson<VendorDto[]>(env.actionApiUrl, '/internal/vendors', undefined, signal)
}

export function fetchPartners(signal?: AbortSignal): Promise<PartnerDto[]> {
  return getJson<PartnerDto[]>(env.actionApiUrl, '/internal/partners', undefined, signal)
}

/** 수집 경로별 마케팅 수신 동의 현황 */
export function fetchMarketingConsents(signal?: AbortSignal): Promise<ConsentStatusDto> {
  return getJson<ConsentStatusDto>(env.actionApiUrl, '/internal/consents', { purpose: '마케팅' }, signal)
}
