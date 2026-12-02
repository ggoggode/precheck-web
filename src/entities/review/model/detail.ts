import type { LogDetailDto } from '../api/historyApi'
import { toHistoryEntry, type HistoryEntry } from './history'
import { isVerdict, type Verdict } from './verdict'
import { toWarnings, withLawNames } from './warning'

/** "이름: 값" 한 쌍 */
export interface LabeledValue {
  label: string
  value: string
}

/** 쟁점 하나의 판정과 그 근거 */
export interface IssueDetail {
  issue: string
  verdict: Verdict | null
  reason: string
  /** 판정에 쓰인 사내 현황 */
  internal: LabeledValue[]
  evidenceIds: string[]
}

export interface ActionStep {
  step: number
  text: string
  evidenceIds: string[]
}

export const DOCUMENT_KINDS = ['reply', 'vendor_reply', 'policy_revision'] as const
export type DocumentKind = (typeof DOCUMENT_KINDS)[number]

// Record라서 문서 종류가 추가되면 여기서 컴파일 에러가 난다
export const DOCUMENT_TITLE: Record<DocumentKind, string> = {
  reply: '내부 회신문',
  vendor_reply: '업체 회신문',
  policy_revision: '처리방침 개정 문구',
}

export interface ReviewDocument {
  kind: DocumentKind
  title: string
  text: string
}

/** 쟁점이 확정되지 않았을 때의 경우별 결과 */
export interface BranchOutcome {
  condition: string
  verdict: Verdict | null
  note: string
}

/** 화면이 쓰는 점검 한 건의 전체 내용 */
export interface ReviewDetail {
  /** 목록과 같은 요약 (일시, 질문, 업체, 최종 결과) */
  entry: HistoryEntry
  /** 판정에 쓴 조건. 2번이 질문에서 뽑았거나 담당자에게 물어 채운 값 */
  inputs: LabeledValue[]
  issues: IssueDetail[]
  /** 분류 단계에서 나온 확인할 의무 */
  obligations: string[]
  actions: ActionStep[]
  documents: ReviewDocument[]
  branches: BranchOutcome[]
  warnings: string[]
  /** 3번이 확인하지 못한 조건 (화면 글로 바꾼 이름) */
  missing: string[]
}

// 3번 이력의 슬롯 이름. 2번 이름(data_origin, counterparty_use 등)은 session 슬라이스가 맡는다
const SLOT_KEYS = [
  'our_role',
  'data_source',
  'counterparty',
  'counterparty_name',
  'sub_vendor_name',
  'purpose',
  'purpose_detail',
  'data_items',
  'ai_training',
  'storage_location',
  'collection_channel',
] as const
type SlotKey = (typeof SLOT_KEYS)[number]

const SLOT_LABEL: Record<SlotKey, string> = {
  our_role: '우리 회사 역할',
  data_source: '정보 출처',
  counterparty: '상대방',
  counterparty_name: '상대 업체',
  sub_vendor_name: '하위 업체',
  purpose: '이용 목적',
  purpose_detail: '구체적 업무',
  data_items: '처리 항목',
  ai_training: 'AI 학습',
  storage_location: '보관 위치',
  collection_channel: '수집 경로',
}

// 3번이 "확인하지 못한 조건"에만 쓰는 이름. 3번 이름에 2번 이름이 섞여 온다 (action: contract_adapter.py의 MISSING_NAME)
const MISSING_ONLY_LABEL: Record<string, string> = {
  data_origin: '정보 출처',
  issue_type: '처리 유형',
  issues: '처리 유형',
  counterparty_use: '상대의 이용 방식',
  counterparty_relation: '상대와의 관계',
  purpose_relation: '당초 수집 목적과의 관련성',
  storage: '보관·학습',
}

/** 확인하지 못한 조건의 이름을 화면 글로. 목록에 없으면(이미 한글 문구인 경우 포함) 그대로 */
export function missingLabel(name: string): string {
  return (SLOT_LABEL as Record<string, string>)[name] ?? MISSING_ONLY_LABEL[name] ?? name
}

/**
 * 회신문의 "- storage_location"처럼 조건 이름만 적힌 줄을 화면 글로 바꾼다.
 * 3번이 회신문을 만들 때 이름을 그대로 찍기 때문이다. 3번이 문구로 바꿔 주면 이 함수는 지운다.
 */
export function withSlotLabels(text: string): string {
  return text.replace(/^([ \t]*-[ \t]*)([a-z_]+)[ \t]*$/gm, (line: string, bullet: string, name: string) => {
    const label = missingLabel(name)
    return label === name ? line : `${bullet}${label}`
  })
}

/**
 * 회신문은 담당자가 복사해 요청자·업체에 보내는 글이라, 서버끼리 쓰는 코드를 읽는 글로 바꾼다.
 * - "- PIPA:26:1@v2023-09-15 개인정보 보호법 제26조 제1항 [의무]"처럼 근거 id 뒤에 이름이 이미 있는 줄은 id만 뺀다
 * - "(근거: PIPA:26:1@v2023-09-15)"처럼 id만 있는 곳은 법 이름과 조·항으로 바꾼다 (법령이 아닌 근거 id는 그대로 둔다)
 * 3번이 회신문을 읽는 글로 만들어 주면 이 함수는 지운다.
 */
export function toDocumentText(text: string): string {
  const withoutListIds = text.replace(/^([ \t]*-[ \t]*)[A-Z][A-Z_]*:\S+[ \t]+(?=\S)/gm, '$1')
  return withLawNames(withSlotLabels(withoutListIds))
}

/** 서버 값을 화면에 적을 글로 바꾼다. 적을 것이 없으면 null */
function toText(value: unknown): string | null {
  if (value === null || value === undefined || value === '') return null
  if (Array.isArray(value)) return value.length > 0 ? value.map(String).join(', ') : null
  // 3번은 확인되지 않은 값을 "unknown"으로 준다
  if (value === 'unknown') return '확인되지 않음'
  return String(value)
}

function toLabeledValues(record: Record<string, unknown>): LabeledValue[] {
  return Object.entries(record).flatMap(([label, raw]) => {
    const value = toText(raw)
    return value === null ? [] : [{ label, value }]
  })
}

function toInputs(slots: Record<string, unknown>): LabeledValue[] {
  const known = SLOT_KEYS.flatMap((key) => {
    const value = toText(slots[key])
    return value === null ? [] : [{ label: SLOT_LABEL[key], value }]
  })
  // 목록에 없는 슬롯이 서버에 추가되면 이름 그대로라도 보여준다
  const extra = toLabeledValues(Object.fromEntries(Object.entries(slots).filter(([key]) => !(SLOT_KEYS as readonly string[]).includes(key))))
  return [...known, ...extra]
}

export function toReviewDetail(dto: LogDetailDto): ReviewDetail {
  const response = dto.response
  const documents = response.documents ?? {}
  return {
    entry: toHistoryEntry(dto),
    inputs: toInputs(dto.slots),
    issues: (response.per_issue ?? []).map((p) => ({
      issue: p.issue,
      verdict: isVerdict(p.verdict) ? p.verdict : null,
      reason: p.reason ?? '',
      internal: toLabeledValues(p.internal ?? {}),
      evidenceIds: p.evidence_ids ?? [],
    })),
    obligations: dto.classification.obligations ?? [],
    actions: (response.actions ?? []).map((a) => ({ step: a.step, text: a.text, evidenceIds: a.evidence_ids ?? [] })),
    documents: DOCUMENT_KINDS.flatMap((kind) => {
      const text = documents[kind]
      return text ? [{ kind, title: DOCUMENT_TITLE[kind], text: toDocumentText(text) }] : []
    }),
    branches: (response.branches ?? []).map((b) => ({
      condition: b.condition,
      verdict: isVerdict(b.verdict) ? b.verdict : null,
      note: b.note ?? '',
    })),
    warnings: toWarnings(response.warnings ?? []),
    missing: [...new Set((response.missing ?? []).map(missingLabel))],
  }
}

/** 점검 한 건이 인용한 근거 id. 쟁점 판정과 해야 할 일에 나온 순서대로, 겹치면 한 번만 */
export function evidenceIdsOf(detail: ReviewDetail): string[] {
  return [...new Set([...detail.issues.flatMap((issue) => issue.evidenceIds), ...detail.actions.flatMap((action) => action.evidenceIds)])]
}
