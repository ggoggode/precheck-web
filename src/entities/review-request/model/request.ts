/**
 * 검토마다 담당자가 남기는 처리 기록. 점검 결과(3번 이력)와 같은 세션 id로 묶인다.
 * 직원이 사내 메신저 등으로 물어본 것을 담당자가 검토하고 답한다. 처리 기록이 없으면 "답변 대기"다.
 * 처리 상태·최종 판정, 요청자, 메모는 3번(action)의 /reviews에 저장한다 (api/requestApi.ts).
 * 직원 확인 요청, 고친 문서, 데모 검토의 기록은 서버 API가 없어 api/requestStorage.ts가 브라우저에 저장한다.
 */
import { parseServerDate } from '@/shared/lib/date'
import type { MemoDto, ProcessDto, ReviewRecordDto } from '../api/requestApi'

/**
 * 담당자 처리 상태. 요청자 확인 중은 모르는 정보를 요청자에게 다시 물어보고 기다리는 상태다.
 * 값은 3번이 저장하는 값과 같다 (3번 app/history/process.py의 ProcessStatus). 이름을 바꾸려면 3번과 함께 바꾼다.
 */
export const PROCESS_STATUSES = ['답변 대기', '검토 중', '요청자 확인 중', '답변 완료'] as const
export type ProcessStatus = (typeof PROCESS_STATUSES)[number]

/** 처리 기록이 없을 때의 상태 */
export const INITIAL_STATUS: ProcessStatus = '답변 대기'
/** 담당자가 끝낸 상태 */
export const DONE_STATUS: ProcessStatus = '답변 완료'

export const MEMO_TAGS = ['확인 필요', '승인 근거', '참고'] as const
export type MemoTag = (typeof MEMO_TAGS)[number]

/** 검토하거나 처리한 사람 */
export interface Person {
  id: string
  name: string
  dept: string
}

export interface Memo {
  id: string
  author: string
  /** ISO 시각 */
  at: string
  text: string
  tag: MemoTag
}

/** 담당자의 처리 상태와 최종 판정 */
export interface ProcessState {
  status: ProcessStatus
  /** 담당자가 정한 최종 판정 (서버 판정 값과 같은 한글). 아직 정하지 않았으면 null */
  finalVerdict: string | null
  savedAt: string
  savedBy: string | null
}

/**
 * 직원이 담당자에게 보낸 확인 요청. 직원 기능(VITE_ENABLE_EMPLOYEE_ROLE)을 켰을 때만 생긴다.
 * 처리 상태는 process에 있고, 여기에는 누가 무엇을 요청했는지와 회신만 둔다.
 */
export interface ConfirmRequest {
  requestedAt: string
  requestedBy: Person
  /** 요청하며 남긴 말. 없으면 "" */
  message: string
  /** 완료할 때 요청자에게 보낸 회신문 */
  reply: string | null
}

/** 세션 하나의 기록 */
export interface ReviewRecord {
  sessionId: string
  question: string
  createdAt: string
  /** 이 브라우저에서 검토를 시작한 사람. 이력에서만 연 건이면 null */
  author: Person | null
  /** 검토가 끝났을 때의 판정 (3번에 닿지 못해도 목록에 보이도록 남긴다) */
  verdict: string | null
  /** 2번에 닿지 못해 데모로 진행한 검토 */
  demo: boolean
  /** 누가 물어봤는지 ("마케팅팀 홍길동"). 담당자가 적지 않았으면 null */
  requester: string | null
  /** 담당자 처리. 아직 손대지 않았으면 null (= 답변 대기) */
  process: ProcessState | null
  request: ConfirmRequest | null
  memos: Memo[]
  /** 담당자가 고친 문서 (문서 종류 → 글) */
  editedDocuments: Record<string, string>
}

/** 처리 상태. 기록이나 처리가 없으면 답변 대기 */
export function processStatusOf(record: ReviewRecord | null | undefined): ProcessStatus {
  return record?.process?.status ?? INITIAL_STATUS
}

/** 담당자가 아직 끝내지 않은 검토인지 */
export function isOpen(record: ReviewRecord | null | undefined): boolean {
  return processStatusOf(record) !== DONE_STATUS
}

/** 이력의 세션과 이 브라우저의 기록을 합쳐, 담당자가 아직 끝내지 않은 검토 수 */
export function countOpen(sessionIds: Iterable<string>, records: Record<string, ReviewRecord>): number {
  const all = new Set([...sessionIds, ...Object.keys(records)])
  return [...all].filter((sessionId) => isOpen(records[sessionId])).length
}

/** 이 사람이 시작했거나 요청한 검토인지 (직원 기능용) */
export function isOwnedBy(record: ReviewRecord | null | undefined, personId: string): boolean {
  return record?.author?.id === personId || record?.request?.requestedBy.id === personId
}

/** 누가 물어봤는지 화면에 적을 글. 담당자가 적은 요청자, 없으면 직원 확인 요청의 요청자 */
export function requesterOf(record: ReviewRecord | null | undefined): string | null {
  if (record?.requester) return record.requester
  const by = record?.request?.requestedBy
  return by ? `${by.dept} ${by.name}` : null
}

/** 답변 완료로 저장할 때 최종 판정을 고르지 않았으면 AI 판정을 그대로 쓴다 */
export function finalVerdictOnSave(status: ProcessStatus, chosen: string | null, aiVerdict: string | null): string | null {
  if (chosen) return chosen
  return status === DONE_STATUS ? aiVerdict : null
}

/** 기록이 없던 세션의 빈 기록 */
export function blankRecord(sessionId: string, question = '', createdAt = ''): ReviewRecord {
  return { sessionId, question, createdAt, author: null, verdict: null, demo: false, requester: null, process: null, request: null, memos: [], editedDocuments: {} }
}

/** 데모 검토는 2번에 닿지 못해 고정 예시로 만든 것이다. 실제 데이터가 아니라 처리 기록을 서버에 보내지 않고 이 브라우저에만 둔다 */
const DEMO_SESSION_PREFIX = 'demo_'

export function isLocalOnlySession(sessionId: string): boolean {
  return sessionId.startsWith(DEMO_SESSION_PREFIX)
}

/** 3번에 저장된 기록에서 화면이 쓰는 부분 */
export interface ServerRecord {
  sessionId: string
  requester: string | null
  process: ProcessState | null
  memos: Memo[]
}

const isProcessStatus = (value: string): value is ProcessStatus => (PROCESS_STATUSES as readonly string[]).includes(value)
const isMemoTag = (value: string): value is MemoTag => (MEMO_TAGS as readonly string[]).includes(value)

function toProcessState(dto: ProcessDto | null): ProcessState | null {
  // 모르는 상태 값이면 저장하지 않은 것(답변 대기)으로 본다
  if (!dto || !isProcessStatus(dto.status)) return null
  return { status: dto.status, finalVerdict: dto.final_verdict, savedAt: parseServerDate(dto.saved_at).toISOString(), savedBy: dto.saved_by }
}

export function toMemo(dto: MemoDto): Memo {
  return { id: String(dto.id), author: dto.author, at: parseServerDate(dto.created_at).toISOString(), text: dto.text, tag: isMemoTag(dto.tag) ? dto.tag : '참고' }
}

export function toServerRecord(dto: ReviewRecordDto): ServerRecord {
  return { sessionId: dto.session_id, requester: dto.requester, process: toProcessState(dto.process), memos: dto.memos.map(toMemo) }
}

/**
 * 이 브라우저의 기록과 3번의 기록을 세션 id로 합친다.
 * 처리 상태·메모는 3번 것만 쓴다 (이 브라우저에 남은 예전 값은 쓰지 않는다). 요청자는 3번에 없을 때만 이 브라우저 값을 쓴다.
 * 데모 검토는 이 브라우저의 기록을 그대로 쓴다.
 */
export function mergeRecords(local: Record<string, ReviewRecord>, server: Record<string, ServerRecord>): Record<string, ReviewRecord> {
  const merged: Record<string, ReviewRecord> = {}
  for (const sessionId of new Set([...Object.keys(local), ...Object.keys(server)])) {
    const mine = local[sessionId]
    if (isLocalOnlySession(sessionId)) {
      if (mine) merged[sessionId] = mine
      continue
    }
    const saved = server[sessionId]
    const base = mine ?? blankRecord(sessionId)
    merged[sessionId] = { ...base, requester: saved?.requester ?? base.requester, process: saved?.process ?? null, memos: saved?.memos ?? [] }
  }
  return merged
}
