import { useState } from 'react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { reviewRequestKeys } from '../api/queryKeys'
import { postMemo, putProcess, putRequester, type ReviewRecordDto } from '../api/requestApi'
import { addMemoLocal, recordReviewLocal, requestConfirmLocal, saveProcessLocal, type Seed } from '../api/requestStorage'
import { INITIAL_STATUS, isLocalOnlySession, type MemoTag, type Person, type ProcessStatus } from '../model/request'

/** 3번이 돌려준 기록 한 건을 받아 둔 목록에 바로 반영하고, 목록을 다시 받게 한다 */
function useApplyRecord() {
  const client = useQueryClient()
  return (record: ReviewRecordDto) => {
    client.setQueryData<ReviewRecordDto[]>(reviewRequestKeys.records(), (prev) =>
      prev ? [...prev.filter((row) => row.session_id !== record.session_id), record] : prev,
    )
    return client.invalidateQueries({ queryKey: reviewRequestKeys.records() })
  }
}

interface SaveProcessInput {
  seed: Seed
  status: ProcessStatus
  finalVerdict: string | null
  /** 확인 요청이 있는 건을 답변 완료로 저장할 때 요청자에게 보낼 회신 */
  reply: string | null
  by: Person
}

/** 담당자가 처리 상태와 최종 판정을 3번에 저장한다. 데모 검토는 이 브라우저에만 저장한다 */
export function useSaveProcess(sessionId: string) {
  const apply = useApplyRecord()
  return useMutation({
    mutationFn: async ({ seed, status, finalVerdict, reply, by }: SaveProcessInput) => {
      const localOnly = isLocalOnlySession(sessionId)
      if (!localOnly) await apply(await putProcess(sessionId, { status, final_verdict: finalVerdict, saved_by: by.name }))
      saveProcessLocal(sessionId, seed, { status, finalVerdict, reply }, by, localOnly)
    },
  })
}

interface AddMemoInput {
  seed: Seed
  by: Person
  text: string
  tag: MemoTag
}

/** 담당자 메모를 3번에 남긴다. 데모 검토는 이 브라우저에만 남긴다 */
export function useAddMemo(sessionId: string) {
  const client = useQueryClient()
  return useMutation({
    mutationFn: async ({ seed, by, text, tag }: AddMemoInput) => {
      if (isLocalOnlySession(sessionId)) {
        addMemoLocal(sessionId, seed, by, text, tag)
        return
      }
      await postMemo(sessionId, { author: by.name, text, tag })
      // 새 메모가 목록에 보인 뒤에 끝난 것으로 본다
      await client.invalidateQueries({ queryKey: reviewRequestKeys.records() })
    },
  })
}

interface RecordReviewInput {
  sessionId: string
  question: string
  author: Person
  verdict: string | null
  demo: boolean
  requester: string | null
}

/**
 * 검토가 끝나면 무엇을 물었는지 이 브라우저에 남기고, 요청자를 적었으면 3번에 저장한다.
 * 3번 저장이 실패해도 검토 흐름은 막지 않는다. 그때는 요청자가 이 브라우저에서만 보이므로
 * requesterSave.failed로 화면에 알리고 retry로 다시 저장하게 한다.
 */
export function useRecordReview() {
  const apply = useApplyRecord()
  const saveRequester = useMutation({
    mutationFn: async ({ sessionId, requester }: { sessionId: string; requester: string }) => apply(await putRequester(sessionId, requester)),
  })
  // 다시 저장하는 동안에도 안내를 그대로 두려고, 첫 저장과 다시 저장을 구분한다
  const [retrying, setRetrying] = useState(false)
  const lastInput = saveRequester.variables
  return {
    recordReview: (input: RecordReviewInput) => {
      recordReviewLocal(input)
      if (input.requester && !input.demo && !isLocalOnlySession(input.sessionId)) saveRequester.mutate({ sessionId: input.sessionId, requester: input.requester })
      else saveRequester.reset()
    },
    requesterSave: {
      /** 요청자를 3번에 저장하지 못했는지 (다시 저장하는 중이면 그 결과가 나올 때까지 true) */
      failed: saveRequester.isError || retrying,
      retrying,
      /** 저장하지 못한 요청자를 다시 저장한다 */
      retry: () => {
        if (!lastInput || retrying) return
        setRetrying(true)
        saveRequester.mutate(lastInput, { onSettled: () => setRetrying(false) })
      },
      /** 새 검토를 시작할 때 앞선 실패 표시를 지운다 */
      reset: () => {
        setRetrying(false)
        saveRequester.reset()
      },
    },
  }
}

/** 직원이 담당자에게 확인을 요청한다 (직원 기능용). 처리 상태는 답변 대기로 돌아간다 */
export function useRequestConfirm(sessionId: string) {
  const apply = useApplyRecord()
  return useMutation({
    mutationFn: async ({ seed, by, message }: { seed: Seed; by: Person; message: string }) => {
      const localOnly = isLocalOnlySession(sessionId)
      if (!localOnly) await apply(await putProcess(sessionId, { status: INITIAL_STATUS, final_verdict: null, saved_by: null }))
      requestConfirmLocal(sessionId, seed, by, message, localOnly)
    },
  })
}
