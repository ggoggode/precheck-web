import type { DocumentDto } from '../api/knowledgeBaseApi'
import { documentBaseOf, sourceLabel, statusLabel } from './evidence'

/** 규정 업데이트의 종류. 화면의 필터와 색 구분에 쓴다 */
export const UPDATE_KINDS = ['법령 개정', '안내서·지침', '처분·결정례'] as const
export type UpdateKind = (typeof UPDATE_KINDS)[number]

export function updateKindOf(sourceType: string): UpdateKind {
  if (sourceType === 'law' || sourceType === 'decree' || sourceType === 'notice') return '법령 개정'
  if (sourceType === 'guide' || sourceType === 'qa') return '안내서·지침'
  return '처분·결정례'
}

const LAW_AREA_LABEL: Record<string, string> = {
  pipa: '개인정보 보호법',
  network: '정보통신망법',
  safety_notice: '안전성 확보조치 고시',
}

/** 규정 업데이트 한 건 = 1번에 들어온 현행·시행 예정 문서 한 판 */
export interface RegulationUpdate {
  id: string
  /** 같은 문서의 판끼리 같은 값. 근거 id의 문서 부분과 비교한다 */
  base: string
  kind: UpdateKind
  title: string
  /** "안내서 2025-07 판이 2024-11 판을 대체합니다." 같은 한 줄 요약 */
  summary: string
  /** "현행 · 개인정보 보호법" */
  meta: string
  /** "2025-07-01" */
  publishedDate: string
  pending: boolean
}

/** 시행 예정 문서 */
export interface UpcomingDocument {
  id: string
  title: string
  date: string
}

export interface RegulationFeed {
  updates: RegulationUpdate[]
  upcoming: UpcomingDocument[]
}

// 목록에 보여줄 최대 건수. 오래된 문서까지 모두 "새 소식"으로 보이지 않게 한다
const FEED_SIZE = 20

function toSummary(doc: DocumentDto, replaces: DocumentDto | undefined): string {
  const head = `${sourceLabel(doc.source_type)} ${doc.version} 판이`
  const body = replaces ? ` ${replaces.version} 판을 대체합니다.` : ' 지식베이스에 들어왔습니다.'
  return head + body + (doc.status === 'pending' ? ' 아직 시행 전입니다.' : '')
}

/** 문서 목록을 최신순 업데이트와 시행 예정 목록으로. today는 한국 날짜 "2026-11-22" */
export function buildRegulationFeed(docs: DocumentDto[], today: string): RegulationFeed {
  const versions = new Map<string, DocumentDto[]>()
  for (const doc of docs) {
    const base = documentBaseOf(doc.document_id)
    versions.set(base, [...(versions.get(base) ?? []), doc])
  }
  const updates = docs
    .filter((doc) => doc.status === 'current' || doc.status === 'pending')
    .sort((a, b) => b.published_date.localeCompare(a.published_date))
    .slice(0, FEED_SIZE)
    .map((doc): RegulationUpdate => {
      const base = documentBaseOf(doc.document_id)
      // 바로 앞 판: 같은 문서 가운데 이 판보다 먼저 나온 것 중 가장 나중 것
      const replaces = (versions.get(base) ?? [])
        .filter((other) => other.published_date < doc.published_date)
        .sort((a, b) => b.published_date.localeCompare(a.published_date))[0]
      return {
        id: doc.document_id,
        base,
        kind: updateKindOf(doc.source_type),
        title: doc.title,
        summary: toSummary(doc, replaces),
        meta: [statusLabel(doc.status), LAW_AREA_LABEL[doc.law_area] ?? doc.law_area].join(' · '),
        publishedDate: doc.published_date,
        pending: doc.status === 'pending',
      }
    })
  const upcoming = docs
    .filter((doc) => doc.status === 'pending' || doc.published_date > today)
    .sort((a, b) => a.published_date.localeCompare(b.published_date))
    .map((doc) => ({ id: doc.document_id, title: doc.title, date: doc.published_date }))
  return { updates, upcoming }
}

/**
 * 검토 한 건이 인용한 문서(근거 id의 문서 부분) 가운데, 검토한 날 뒤에 새 판이 나왔거나 시행을 앞둔 판이 있는 업데이트.
 * 시행 예정 판은 검토 날짜와 상관없이 모두 넣는다. reviewedOn은 "2026-11-22" 꼴로 publishedDate와 같은 꼴이어야 한다.
 */
export function newerVersionsSince(citedBases: ReadonlySet<string>, reviewedOn: string, updates: RegulationUpdate[]): RegulationUpdate[] {
  return updates.filter((update) => citedBases.has(update.base) && (update.pending || reviewedOn < update.publishedDate))
}
