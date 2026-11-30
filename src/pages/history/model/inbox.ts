import { isVerdict, type HistoryEntry, type HistoryOutcome, type IssueVerdict, type Verdict } from '@/entities/review'
import { DONE_STATUS, isOwnedBy, processStatusOf, requesterOf, type ConfirmRequest, type ProcessStatus, type ReviewRecord } from '@/entities/review-request'

/** 검토함 한 줄 = 3번 이력(세션마다 가장 나중 기록) + 이 브라우저의 처리 기록 */
export interface InboxRow {
  sessionId: string
  /** 3번 기록 id. 3번에 없는 건(데모, 3번에 닿지 못함)이면 null */
  logId: number | null
  question: string
  createdAt: Date
  /** 처리를 저장했으면 그 시각, 없으면 검토 시각 */
  updatedAt: Date
  counterparty: string | null
  subVendor: string | null
  /** AI 판정. 3번 기록도 남긴 판정도 없으면 null */
  outcome: HistoryOutcome | null
  issues: IssueVerdict[]
  internalEnabled: boolean
  /** 누가 물어봤는지. 모르면 null */
  requester: string | null
  /** 담당자 처리 상태. 손대지 않았으면 답변 대기 */
  status: ProcessStatus
  finalVerdict: Verdict | null
  /** 직원의 확인 요청 (직원 기능을 켰을 때만) */
  request: ConfirmRequest | null
  demo: boolean
  mine: boolean
}

function fromRecordOnly(record: ReviewRecord): Pick<InboxRow, 'logId' | 'question' | 'createdAt' | 'counterparty' | 'subVendor' | 'outcome' | 'issues' | 'internalEnabled'> {
  return {
    logId: null,
    question: record.question,
    createdAt: new Date(record.createdAt),
    counterparty: null,
    subVendor: null,
    outcome: isVerdict(record.verdict) ? { kind: 'verdict', verdict: record.verdict } : null,
    issues: [],
    internalEnabled: true,
  }
}

/**
 * 이력과 기록을 세션 id로 묶는다. 최근에 바뀐 것부터.
 * entries는 latestPerSession을 거친 목록이다.
 */
export function toInboxRows(entries: HistoryEntry[], records: Record<string, ReviewRecord>, userId: string): InboxRow[] {
  const bySession = new Map(entries.map((entry) => [entry.sessionId, entry]))
  const sessionIds = new Set([...bySession.keys(), ...Object.keys(records)])
  return [...sessionIds]
    .map((sessionId): InboxRow => {
      const entry = bySession.get(sessionId)
      const record = records[sessionId] ?? null
      const base = entry
        ? {
            logId: entry.id,
            question: entry.question,
            createdAt: entry.createdAt,
            counterparty: entry.counterparty,
            subVendor: entry.subVendor,
            outcome: entry.outcome,
            issues: entry.issues,
            internalEnabled: entry.internalEnabled,
          }
        : fromRecordOnly(record!)
      const process = record?.process ?? null
      return {
        sessionId,
        ...base,
        updatedAt: process ? new Date(process.savedAt) : base.createdAt,
        requester: requesterOf(record),
        status: processStatusOf(record),
        finalVerdict: isVerdict(process?.finalVerdict) ? process.finalVerdict : null,
        request: record?.request ?? null,
        demo: record?.demo ?? false,
        mine: isOwnedBy(record, userId),
      }
    })
    .filter((row) => row.question)
    .sort((a, b) => b.updatedAt.getTime() - a.updatedAt.getTime())
}

/** 검토함 필터: 담당자가 끝내지 않은 것, 끝낸 것, 전체 */
export const INBOX_FILTERS = ['open', 'done', 'all'] as const
export type InboxFilter = (typeof INBOX_FILTERS)[number]

export const FILTER_LABEL: Record<'manager' | 'employee', Record<InboxFilter, string>> = {
  manager: { open: '답변 필요', done: '답변 완료', all: '전체' },
  employee: { open: '확인 중', done: '확인 완료', all: '전체' },
}

export function matchesFilter(row: InboxRow, filter: InboxFilter): boolean {
  switch (filter) {
    case 'open':
      return row.status !== DONE_STATUS
    case 'done':
      return row.status === DONE_STATUS
    case 'all':
      return true
  }
}

/** 질문, 업체, 요청자에서 찾는다 */
export function matchesSearch(row: InboxRow, term: string): boolean {
  const needle = term.trim().toLowerCase()
  if (!needle) return true
  return [row.question, row.counterparty, row.subVendor, row.requester].some((value) => value?.toLowerCase().includes(needle))
}
