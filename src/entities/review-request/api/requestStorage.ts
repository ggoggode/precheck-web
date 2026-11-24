import { createLocalStore } from '@/shared/lib/local-store'
import { DONE_STATUS, INITIAL_STATUS, type MemoTag, type Person, type ProcessStatus, type ReviewRecord } from '../model/request'

// 처리 상태·메모·확인 요청은 아직 서버 API가 없다. 이 브라우저(localStorage)에 저장한다.
// 화면은 이 파일의 함수만 부르므로, API가 생기면 이 파일 안쪽만 서버 요청으로 바꾼다.

type Records = Record<string, ReviewRecord>

const isRecords = (value: unknown): value is Records => typeof value === 'object' && value !== null && !Array.isArray(value)

export const recordStore = createLocalStore<Records>('precheck.reviewRecords.v3', {}, isRecords)

const now = () => new Date().toISOString()
const newId = () => Math.random().toString(36).slice(2, 10)

function blank(sessionId: string, question: string, createdAt: string): ReviewRecord {
  return { sessionId, question, createdAt, author: null, verdict: null, demo: false, requester: null, process: null, request: null, memos: [], editedDocuments: {} }
}

/** 기록을 고친다. 없으면 seed로 새로 만든다 (이력에서만 보이던 건에 메모를 붙일 때 등) */
function update(sessionId: string, seed: { question: string; createdAt: string }, change: (record: ReviewRecord) => ReviewRecord) {
  recordStore.set((prev) => {
    const current = prev[sessionId] ?? blank(sessionId, seed.question, seed.createdAt)
    return { ...prev, [sessionId]: change(current) }
  })
}

/** 검토가 끝나면 무엇을 물었는지, 누가 물어봤는지 남긴다 */
export function recordReview(input: { sessionId: string; question: string; author: Person; verdict: string | null; demo: boolean; requester: string | null }) {
  update(input.sessionId, { question: input.question, createdAt: now() }, (record) => ({
    ...record,
    question: input.question,
    author: record.author ?? input.author,
    verdict: input.verdict,
    demo: input.demo,
    requester: input.requester ?? record.requester,
  }))
}

/** 직원이 담당자에게 확인을 요청한다 (직원 기능용). 처리 상태는 답변 대기로 돌아간다 */
export function requestConfirm(sessionId: string, seed: { question: string; createdAt: string }, by: Person, message: string) {
  const at = now()
  update(sessionId, seed, (record) => ({
    ...record,
    request: { requestedAt: at, requestedBy: by, message, reply: null },
    process: { status: INITIAL_STATUS, finalVerdict: null, savedAt: at, savedBy: null },
  }))
}

/**
 * 담당자가 처리 상태와 최종 판정을 저장한다.
 * 확인 요청이 있는 건을 답변 완료로 저장하면 reply를 요청자에게 회신한 것으로 남긴다.
 */
export function saveProcess(
  sessionId: string,
  seed: { question: string; createdAt: string },
  change: { status: ProcessStatus; finalVerdict: string | null; reply: string | null },
  by: Person,
) {
  update(sessionId, seed, (record) => ({
    ...record,
    process: { status: change.status, finalVerdict: change.finalVerdict, savedAt: now(), savedBy: by.name },
    request: record.request && change.status === DONE_STATUS ? { ...record.request, reply: change.reply } : record.request,
  }))
}

export function addMemo(sessionId: string, seed: { question: string; createdAt: string }, by: Person, text: string, tag: MemoTag) {
  update(sessionId, seed, (record) => ({ ...record, memos: [...record.memos, { id: newId(), author: by.name, at: now(), text, tag }] }))
}

export function editDocument(sessionId: string, seed: { question: string; createdAt: string }, kind: string, text: string) {
  update(sessionId, seed, (record) => ({ ...record, editedDocuments: { ...record.editedDocuments, [kind]: text } }))
}
