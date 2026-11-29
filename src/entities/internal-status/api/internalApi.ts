import { deleteResource, getJson, patchJson, postJson } from '@/shared/api/http'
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
  // 아래는 사내 현황 관리가 들어오면서 추가된 값. 예전 서버는 주지 않는다
  data_items?: string[]
  clause_ref?: string | null
  /** 처리방침에 수탁자로 공개됐는지 */
  disclosed?: boolean
  subcontractor_details?: SubcontractorDto[]
}

export interface SubcontractorDto {
  name: string
  service: string
  storage_location: string
  /** 위탁자(당사) 동의일 "YYYY-MM-DD". 동의 전이면 null */
  consented_at: string | null
  /** 처리방침에 재수탁자로 공개됐는지 */
  disclosed: boolean
}

export interface ContractBody {
  re_entrustment: string
  overseas_transfer_allowed: boolean
  ai_training_allowed: boolean
  clause_ref: string | null
}

/** PATCH /internal/vendors/{name}. 보낸 값만 바뀐다 */
export interface VendorPatchBody {
  service?: string
  data_items?: string[]
  storage_location?: string
  status?: string
  contract?: ContractBody
  disclosed?: boolean
}

export interface VendorCreateBody extends VendorPatchBody {
  name: string
  service: string
  storage_location: string
  status: string
}

/** PATCH 재수탁사. consented_at을 null로 보내면 동의 전으로 돌린다 */
export interface SubcontractorPatchBody {
  service?: string
  storage_location?: string
  consented_at?: string | null
  disclosed?: boolean
}

export interface SubcontractorCreateBody {
  name: string
  service: string
  storage_location: string
  consented_at: string | null
  disclosed: boolean
}

/** GET /internal/changes 한 줄 (관리자) */
export interface InternalChangeDto {
  id: number
  target_type: string
  target_name: string
  vendor_name: string
  action: string
  changes: { field: string; before: string | null; after: string | null }[]
  actor_id: string | null
  actor_name: string
  created_at: string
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

const vendorPath = (name: string) => `/internal/vendors/${encodeURIComponent(name)}`
const subPath = (vendor: string, sub: string) => `${vendorPath(vendor)}/subcontractors/${encodeURIComponent(sub)}`

export function postVendor(body: VendorCreateBody): Promise<VendorDto> {
  return postJson<VendorDto>(env.actionApiUrl, '/internal/vendors', body)
}

export function patchVendor(name: string, body: VendorPatchBody): Promise<VendorDto> {
  return patchJson<VendorDto>(env.actionApiUrl, vendorPath(name), body)
}

export function postSubcontractor(vendor: string, body: SubcontractorCreateBody): Promise<VendorDto> {
  return postJson<VendorDto>(env.actionApiUrl, `${vendorPath(vendor)}/subcontractors`, body)
}

export function patchSubcontractor(vendor: string, sub: string, body: SubcontractorPatchBody): Promise<VendorDto> {
  return patchJson<VendorDto>(env.actionApiUrl, subPath(vendor, sub), body)
}

export function deleteSubcontractor(vendor: string, sub: string): Promise<void> {
  return deleteResource(env.actionApiUrl, subPath(vendor, sub))
}

/** 사내 현황 변경 이력, 최신순 (관리자만) */
export function fetchInternalChanges(limit: number, signal?: AbortSignal): Promise<InternalChangeDto[]> {
  return getJson<InternalChangeDto[]>(env.actionApiUrl, '/internal/changes', { limit }, signal)
}
