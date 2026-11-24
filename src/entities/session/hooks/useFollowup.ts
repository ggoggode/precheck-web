import { useMutation } from '@tanstack/react-query'
import { ApiError } from '@/shared/api/http'
import { env } from '@/shared/config/env'
import { askFollowup } from '../api/sessionApi'
import { appendFollowup, readFollowups } from '../api/followupStorage'
import { demoFollowup, isDemoSession } from '../model/demo'
import { toFollowupRequest, toFollowupTurn, type FollowupContext, type FollowupTurn } from '../model/followup'

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms))

interface AskInput {
  question: string
  context: FollowupContext
}

/** 판정이 끝난 검토에 추가로 묻고, 답을 이 브라우저의 질의응답에 붙인다. 2번에 닿지 않으면 데모 답을 쓴다 */
export function useAskFollowup(sessionId: string) {
  return useMutation({
    mutationFn: async ({ question, context }: AskInput): Promise<FollowupTurn> => {
      const askedAt = new Date()
      let turn: FollowupTurn
      if (isDemoSession(sessionId)) {
        await wait(1200)
        turn = toFollowupTurn(demoFollowup(sessionId, question), question, askedAt, true)
      } else {
        try {
          const dto = await askFollowup(sessionId, toFollowupRequest(question, readFollowups(sessionId), context))
          turn = toFollowupTurn(dto, question, askedAt, false)
        } catch (error) {
          if (!env.demoFallback || !(error instanceof ApiError && error.status === 0)) throw error
          await wait(1200)
          turn = toFollowupTurn(demoFollowup(sessionId, question), question, askedAt, true)
        }
      }
      appendFollowup(sessionId, turn)
      return turn
    },
  })
}
