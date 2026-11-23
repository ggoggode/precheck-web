import type { ChunkDto } from '../api/knowledgeBaseApi'

export const SOURCE_TYPES = ['law', 'decree', 'notice', 'guide', 'qa', 'decision', 'dispute', 'precedent'] as const
export type SourceType = (typeof SOURCE_TYPES)[number]

export const SOURCE_LABEL: Record<SourceType, string> = {
  law: '법령',
  decree: '시행령',
  notice: '고시',
  guide: '안내서',
  qa: '질의응답',
  decision: '처분·결정례',
  dispute: '분쟁조정',
  precedent: '판례',
}

/** 근거가 얼마나 강하게 묶는지. 법령·시행령·고시는 의무, 안내서는 권고, 나머지는 참고 */
export type Binding = 'mandatory' | 'recommended' | 'reference'

export const BINDING_LABEL: Record<Binding, string> = {
  mandatory: '의무',
  recommended: '권고',
  reference: '참고',
}

/** 1번 문서·조각의 상태 */
export const KB_STATUSES = ['current', 'pending', 'superseded', 'repealed'] as const
export type KbStatus = (typeof KB_STATUSES)[number]

export const STATUS_LABEL: Record<KbStatus, string> = {
  current: '현행',
  pending: '시행 예정',
  superseded: '구판',
  repealed: '폐지',
}

export function statusLabel(status: string): string {
  return (KB_STATUSES as readonly string[]).includes(status) ? STATUS_LABEL[status as KbStatus] : status
}

function isSourceType(value: string): value is SourceType {
  return (SOURCE_TYPES as readonly string[]).includes(value)
}

export function sourceLabel(sourceType: string): string {
  return isSourceType(sourceType) ? SOURCE_LABEL[sourceType] : sourceType
}

export function bindingOf(sourceType: string): Binding {
  if (sourceType === 'law' || sourceType === 'decree' || sourceType === 'notice') return 'mandatory'
  if (sourceType === 'guide') return 'recommended'
  return 'reference'
}

/** 화면이 쓰는 근거 하나 */
export interface Evidence {
  id: string
  /** "개인정보 보호법 제17조 제1항" */
  title: string
  text: string
  binding: Binding
  /** "법령 · 현행 · 2023-09-15 시행" */
  meta: string
  /** 현행이 아니면 다시 확인하라는 안내 */
  outdated: boolean
}

function dateText(dto: ChunkDto): string | null {
  if (dto.effective_date) return `${dto.effective_date} 시행`
  if (dto.decision_date) return `${dto.decision_date} 결정`
  if (dto.published_date) return `${dto.published_date} 발행`
  return null
}

export function toEvidence(dto: ChunkDto): Evidence {
  return {
    id: dto.chunk_id,
    title: [dto.source_title, dto.article ?? dto.section_path].filter(Boolean).join(' '),
    text: dto.text,
    binding: bindingOf(dto.source_type),
    meta: [sourceLabel(dto.source_type), statusLabel(dto.status), dateText(dto)].filter(Boolean).join(' · '),
    outdated: dto.status === 'superseded' || dto.status === 'repealed',
  }
}

/** 근거 id의 문서 부분. "PIPA:17:1@v2023-09-15" → "PIPA", "GUIDE_UNIFIED@v2025-07#위탁" → "GUIDE_UNIFIED" */
export function documentBaseOf(id: string): string {
  return id.split(/[:@#]/)[0]
}
