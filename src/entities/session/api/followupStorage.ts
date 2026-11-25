import { createLocalStore } from '@/shared/lib/local-store'
import type { FollowupTurn } from '../model/followup'

// 추가 질의응답은 이 브라우저에 둔다. 2번은 질의응답을 저장하지 않고, 3번에도 아직 저장 API가 없다.

type FollowupsBySession = Record<string, FollowupTurn[]>

const isFollowups = (value: unknown): value is FollowupsBySession => typeof value === 'object' && value !== null && !Array.isArray(value)

const followupStore = createLocalStore<FollowupsBySession>('precheck.followups.v1', {}, isFollowups)

const EMPTY: FollowupTurn[] = []

export function appendFollowup(sessionId: string, turn: FollowupTurn) {
  followupStore.set((prev) => ({ ...prev, [sessionId]: [...(prev[sessionId] ?? []), turn] }))
}

export function readFollowups(sessionId: string): FollowupTurn[] {
  return followupStore.get()[sessionId] ?? EMPTY
}

/** 검토 한 건의 질의응답. 새로 묻거나 다른 탭에서 바뀌면 다시 그린다 */
export function useFollowups(sessionId: string): FollowupTurn[] {
  return followupStore.use()[sessionId] ?? EMPTY
}
