import { useMutation } from '@tanstack/react-query'
import { ApiError } from '@/shared/api/http'
import { env } from '@/shared/config/env'
import { createSession, sendAnswers, sendMessage } from '../api/sessionApi'
import { DEMO_SESSION_PREFIX, demoQuestionStep, demoValidatedStep, isDemoSession } from '../model/demo'
import { toSessionStep, type SessionStep } from '../model/session'

/** 보낸 결과. demo면 2번에 닿지 못해 데모 응답을 쓴 것이다 */
export interface SessionResult {
  step: SessionStep
  demo: boolean
}

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms))

/** 2번 서버에 닿지 못했는지 (꺼져 있거나 주소가 틀림) */
function isUnreachable(error: unknown): boolean {
  return error instanceof ApiError && error.status === 0
}

/** 새 세션을 만들고 첫 질문을 보낸다. 2번에 닿지 않으면 데모 응답으로 흐름을 보여준다 (C6.2) */
export function useStartSession() {
  return useMutation({
    mutationFn: async (question: string): Promise<SessionResult> => {
      try {
        const { session_id } = await createSession()
        return { step: toSessionStep(await sendMessage(session_id, question)), demo: false }
      } catch (error) {
        if (!env.demoFallback || !isUnreachable(error)) throw error
        await wait(1200)
        const sessionId = `${DEMO_SESSION_PREFIX}${Date.now().toString(36)}`
        return { step: toSessionStep(demoQuestionStep(sessionId)), demo: true }
      }
    },
  })
}

/** 되묻기 답을 보낸다. 데모 세션이면 데모 판정을 돌려준다 */
export function useAnswerSession() {
  return useMutation({
    mutationFn: async ({ sessionId, answers }: { sessionId: string; answers: Record<string, string> }): Promise<SessionResult> => {
      if (isDemoSession(sessionId)) {
        await wait(3000)
        return { step: toSessionStep(demoValidatedStep(sessionId)), demo: true }
      }
      return { step: toSessionStep(await sendAnswers(sessionId, answers)), demo: false }
    },
  })
}
