import { createLocalStore } from '@/shared/lib/local-store'
import { blankRecord, DONE_STATUS, INITIAL_STATUS, type MemoTag, type Person, type ProcessStatus, type ReviewRecord } from '../model/request'

// 처리 상태·최종 판정, 요청자, 메모는 3번(action)에 저장한다 (api/requestApi.ts, hooks/useReviewMutations.ts).
// 이 파일은 서버 API가 아직 없는 것만 이 브라우저(localStorage)에 둔다:
// - 무엇을 물었는지와 그때의 판정 (3번에 닿지 못해도 목록에 보이도록), 누가 시작했는지
// - 직원의 확인 요청과 회신 (직원 기능), 담당자가 고친 문서
// - 데모 검토의 처리 상태·메모 (실제 데이터가 아니라 서버에 보내지 않는다)

type Records = Record<string, ReviewRecord>

const isRecords = (value: unknown): value is Records => typeof value === 'object' && value !== null && !Array.isArray(value)

export const recordStore = createLocalStore<Records>('precheck.reviewRecords.v3', {}, isRecords)

export type Seed = { question: string; createdAt: string }

const now = () => new Date().toISOString()
const newId = () => Math.random().toString(36).slice(2, 10)

/** 기록을 고친다. 없으면 seed로 새로 만든다 (이력에서만 보이던 건에 요청을 붙일 때 등) */
function update(sessionId: string, seed: Seed, change: (record: ReviewRecord) => ReviewRecord) {
  recordStore.set((prev) => {
    const current = prev[sessionId] ?? blankRecord(sessionId, seed.question, seed.createdAt)
    return { ...prev, [sessionId]: change(current) }
  })
}

/** 검토가 끝나면 무엇을 물었는지, 누가 물어봤는지 남긴다. 요청자는 서버 저장이 실패해도 이 브라우저에는 보이도록 여기에도 둔다 */
export function recordReviewLocal(input: { sessionId: string; question: string; author: Person; verdict: string | null; demo: boolean; requester: string | null }) {
  update(input.sessionId, { question: input.question, createdAt: now() }, (record) => ({
    ...record,
    question: input.question,
    author: record.author ?? input.author,
    verdict: input.verdict,
    demo: input.demo,
    requester: input.requester ?? record.requester,
  }))
}

/** 직원이 담당자에게 확인을 요청한 것을 남긴다 (직원 기능용). withProcess면 처리 상태도 답변 대기로 되돌린다 (데모 검토) */
export function requestConfirmLocal(sessionId: string, seed: Seed, by: Person, message: string, withProcess: boolean) {
  const at = now()
  update(sessionId, seed, (record) => ({
    ...record,
    request: { requestedAt: at, requestedBy: by, message, reply: null },
    process: withProcess ? { status: INITIAL_STATUS, finalVerdict: null, savedAt: at, savedBy: null } : record.process,
  }))
}

/**
 * 확인 요청이 있는 건을 답변 완료로 저장하면 reply를 요청자에게 회신한 것으로 남긴다.
 * withProcess면 처리 상태와 최종 판정도 이 브라우저에 저장한다 (데모 검토).
 */
export function saveProcessLocal(
  sessionId: string,
  seed: Seed,
  change: { status: ProcessStatus; finalVerdict: string | null; reply: string | null },
  by: Person,
  withProcess: boolean,
) {
  update(sessionId, seed, (record) => ({
    ...record,
    process: withProcess ? { status: change.status, finalVerdict: change.finalVerdict, savedAt: now(), savedBy: by.name } : record.process,
    request: record.request && change.status === DONE_STATUS ? { ...record.request, reply: change.reply } : record.request,
  }))
}

/** 데모 검토의 메모 */
export function addMemoLocal(sessionId: string, seed: Seed, by: Person, text: string, tag: MemoTag) {
  update(sessionId, seed, (record) => ({ ...record, memos: [...record.memos, { id: newId(), author: by.name, at: now(), text, tag }] }))
}

export function editDocument(sessionId: string, seed: Seed, kind: string, text: string) {
  update(sessionId, seed, (record) => ({ ...record, editedDocuments: { ...record.editedDocuments, [kind]: text } }))
}
