import { parseServerDate } from '@/shared/lib/date'
import type { IssueStatsDto, LogSummaryDto } from '../api/historyApi'
import { ISSUES } from './issue'
import { VERDICTS, isVerdict, type Verdict } from './verdict'

/** 이력 한 줄의 결과: 판정이 났거나, 정보가 모자라 되물었거나 (question은 그때 물은 질문) */
export type HistoryOutcome = { kind: 'verdict'; verdict: Verdict } | { kind: 'need-info'; question: string | null }

/** 점검 한 건 안의 쟁점 하나. 최종 결과는 이 판정들 중 가장 엄격한 것이다 */
export interface IssueVerdict {
  issue: string
  /** 판정을 모르면 null (예전 서버 응답) */
  verdict: Verdict | null
  reason: string
}

/** 화면이 쓰는 이력 한 줄 */
export interface HistoryEntry {
  id: number
  /** 2번 세션 id. 되묻기를 거치면 한 세션에 기록이 여러 줄 생긴다 */
  sessionId: string
  question: string
  /** 상대 업체 이름. 모르면 null */
  counterparty: string | null
  /** 재위탁일 때 하위 업체 이름. 없으면 null */
  subVendor: string | null
  outcome: HistoryOutcome
  issues: IssueVerdict[]
  /** 사내 현황 연동을 끈 비교 실험 기록이면 false */
  internalEnabled: boolean
  createdAt: Date
}

export function toHistoryEntry(dto: LogSummaryDto): HistoryEntry {
  return {
    id: dto.id,
    sessionId: dto.session_id,
    question: dto.question,
    counterparty: dto.counterparty_name || null,
    subVendor: dto.sub_vendor_name || null,
    // 판정 값이 없거나 모르는 값이면 되물은 기록으로 본다
    outcome: isVerdict(dto.verdict)
      ? { kind: 'verdict', verdict: dto.verdict }
      : { kind: 'need-info', question: dto.need_info_question || null },
    issues: dto.per_issue
      ? dto.per_issue.map((p) => ({ issue: p.issue, verdict: isVerdict(p.verdict) ? p.verdict : null, reason: p.reason }))
      : dto.issues.map((issue) => ({ issue, verdict: null, reason: '' })),
    internalEnabled: dto.internal_enabled,
    createdAt: parseServerDate(dto.created_at),
  }
}

/** 같은 세션의 기록 가운데 가장 나중 것만 남긴다 (되묻기 뒤 판정이 나면 판정 줄이 남는다). 순서는 유지한다 */
export function latestPerSession(entries: HistoryEntry[]): HistoryEntry[] {
  const latest = new Map<string, HistoryEntry>()
  for (const entry of entries) {
    const prev = latest.get(entry.sessionId)
    if (!prev || entry.id > prev.id) latest.set(entry.sessionId, entry)
  }
  return entries.filter((entry) => latest.get(entry.sessionId) === entry)
}

export interface VerdictCount {
  verdict: Verdict
  count: number
}

export interface IssueStatRow {
  issue: string
  total: number
  counts: VerdictCount[]
}

/** 화면이 쓰는 통계 */
export interface IssueStats {
  total: number
  needInfo: number
  /** 판정 4종을 항상 같은 순서로, 없는 판정은 0건 */
  overall: VerdictCount[]
  /** 쟁점 전체. 기록이 많은 쟁점부터, 기록이 없는 쟁점(total 0)은 뒤에 */
  byIssue: IssueStatRow[]
}

function countByVerdict(counts: Record<string, number>): VerdictCount[] {
  return VERDICTS.map((verdict) => ({ verdict, count: counts[verdict] ?? 0 }))
}

export function toIssueStats(dto: IssueStatsDto): IssueStats {
  // 정해진 쟁점을 먼저 놓고, 목록에 없는 쟁점이 서버에서 오면 뒤에 붙인다
  const names = [...ISSUES, ...Object.keys(dto.by_issue).filter((name) => !(ISSUES as readonly string[]).includes(name))]
  const byIssue = names
    .map((issue, order) => {
      const verdictCounts = countByVerdict(dto.by_issue[issue] ?? {})
      return { issue, order, counts: verdictCounts, total: verdictCounts.reduce((sum, c) => sum + c.count, 0) }
    })
    // 기록이 많은 순. 건수가 같으면(기록 없는 쟁점 포함) 정해진 순서
    .sort((a, b) => b.total - a.total || a.order - b.order)
    .map(({ issue, counts, total }) => ({ issue, counts, total }))
  return { total: dto.total, needInfo: dto.need_info, overall: countByVerdict(dto.overall), byIssue }
}
