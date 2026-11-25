import type { HistoryEntry } from '@/entities/review'
import { DONE_STATUS, PROCESS_STATUSES, processStatusOf, requesterOf, type ProcessStatus, type ReviewRecord } from '@/entities/review-request'

/** 부서별·오래 기다린 검토 목록에 보여줄 개수 */
export const TOP_DEPTS = 5
export const TOP_WAITING = 5

const HOUR = 60 * 60 * 1000
const DAY = 24 * HOUR

export interface StatusCount {
  status: ProcessStatus
  count: number
}

export interface AnswerTime {
  /** 답변 완료로 저장한 검토 수 (시간을 잰 건수) */
  count: number
  medianMs: number
  /** 24시간 안에 답변 완료한 비율 (0~100) */
  within24hPercent: number
}

export interface DeptCount {
  dept: string
  total: number
  /** 아직 답변 완료가 아닌 것 */
  open: number
}

export interface WaitingReview {
  entry: HistoryEntry
  status: ProcessStatus
  requester: string | null
  /** 검토를 시작한 뒤 지난 시간 */
  waitedMs: number
}

export interface ProcessingSummary {
  total: number
  byStatus: StatusCount[]
  /** 답변 완료가 한 건도 없으면 null */
  answerTime: AnswerTime | null
  byDept: DeptCount[]
  /** 요청자를 적지 않은 검토 수 */
  noRequester: number
  waiting: WaitingReview[]
}

/** "마케팅팀 홍길동" → "마케팅팀". 한 단어면 그대로 (부서만 적었거나 이름만 적은 경우) */
export function deptOf(requester: string | null): string | null {
  const trimmed = requester?.trim()
  if (!trimmed) return null
  return trimmed.split(/\s+/)[0]
}

function median(values: number[]): number {
  const sorted = [...values].sort((a, b) => a - b)
  const mid = Math.floor(sorted.length / 2)
  return sorted.length % 2 === 1 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2
}

/**
 * 검토(세션별 마지막 기록)와 3번에 저장된 처리 기록으로 처리 현황을 만든다.
 * 답변까지 걸린 시간 = 검토 시작(이력 시각)부터 답변 완료로 마지막 저장한 시각까지. 완료 뒤 다시 저장하면 그만큼 길어진다.
 */
export function buildProcessingSummary(entries: HistoryEntry[], records: Record<string, ReviewRecord>, now: Date): ProcessingSummary {
  const statusOf = (entry: HistoryEntry) => processStatusOf(records[entry.sessionId])

  const byStatus = PROCESS_STATUSES.map((status) => ({ status, count: entries.filter((entry) => statusOf(entry) === status).length }))

  const durations = entries
    .filter((entry) => statusOf(entry) === DONE_STATUS)
    .map((entry) => {
      const savedAt = records[entry.sessionId]?.process?.savedAt
      return savedAt ? new Date(savedAt).getTime() - entry.createdAt.getTime() : null
    })
    .filter((ms): ms is number => ms !== null && ms >= 0)
  const answerTime =
    durations.length > 0
      ? { count: durations.length, medianMs: median(durations), within24hPercent: Math.round((durations.filter((ms) => ms <= DAY).length / durations.length) * 100) }
      : null

  const depts = new Map<string, DeptCount>()
  let noRequester = 0
  for (const entry of entries) {
    const dept = deptOf(requesterOf(records[entry.sessionId]))
    if (!dept) {
      noRequester += 1
      continue
    }
    const row = depts.get(dept) ?? { dept, total: 0, open: 0 }
    row.total += 1
    if (statusOf(entry) !== DONE_STATUS) row.open += 1
    depts.set(dept, row)
  }
  const byDept = [...depts.values()].sort((a, b) => b.total - a.total || a.dept.localeCompare(b.dept, 'ko')).slice(0, TOP_DEPTS)

  const waiting = entries
    .filter((entry) => statusOf(entry) !== DONE_STATUS)
    .map((entry) => ({ entry, status: statusOf(entry), requester: requesterOf(records[entry.sessionId]), waitedMs: now.getTime() - entry.createdAt.getTime() }))
    .sort((a, b) => b.waitedMs - a.waitedMs)
    .slice(0, TOP_WAITING)

  return { total: entries.length, byStatus, answerTime, byDept, noRequester, waiting }
}

/** 걸린 시간을 읽기 쉽게: 1시간 안 = "N분", 이틀 안 = "N.N시간", 그 뒤 = "N.N일" */
export function formatDuration(ms: number): string {
  if (ms < HOUR) return `${Math.max(1, Math.round(ms / 60000))}분`
  if (ms < 2 * DAY) return `${(ms / HOUR).toFixed(1).replace(/\.0$/, '')}시간`
  return `${(ms / DAY).toFixed(1).replace(/\.0$/, '')}일`
}
