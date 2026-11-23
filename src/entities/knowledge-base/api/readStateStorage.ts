import { createLocalStore } from '@/shared/lib/local-store'

// 규정 업데이트를 읽었는지. 서버에 사용자별 읽음 기록이 생기기 전까지 이 브라우저에 둔다
type ReadState = Record<string, string>

const isReadState = (value: unknown): value is ReadState => typeof value === 'object' && value !== null && !Array.isArray(value)

export const readStateStore = createLocalStore<ReadState>('precheck.readUpdates.v1', {}, isReadState)

export function markUpdatesRead(ids: string[]) {
  const at = new Date().toISOString()
  readStateStore.set((prev) => ({ ...prev, ...Object.fromEntries(ids.map((id) => [id, at])) }))
}
