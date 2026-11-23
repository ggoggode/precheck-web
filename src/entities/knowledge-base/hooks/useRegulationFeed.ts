import { useQuery } from '@tanstack/react-query'
import { toKoreanDateKey } from '@/shared/lib/date'
import { fetchDocuments } from '../api/knowledgeBaseApi'
import { readStateStore } from '../api/readStateStorage'
import { buildRegulationFeed } from '../model/updates'

/** 규정 업데이트 목록과 시행 예정 문서 */
export function useRegulationFeed() {
  return useQuery({
    queryKey: ['knowledge-base', 'documents'],
    queryFn: ({ signal }) => fetchDocuments(signal),
    select: (docs) => buildRegulationFeed(docs, toKoreanDateKey(new Date())),
    // 문서는 자주 바뀌지 않는다. 화면을 옮겨 다닐 때마다 다시 부르지 않는다
    staleTime: 5 * 60 * 1000,
  })
}

/** 읽은 업데이트 id → 읽은 시각 */
export function useReadUpdates(): Record<string, string> {
  return readStateStore.use()
}

/** 아직 읽지 않은 업데이트 수. 사이드바 배지에 쓴다 */
export function useUnreadUpdateCount(): number {
  const feed = useRegulationFeed()
  const read = useReadUpdates()
  return feed.data?.updates.filter((update) => !read[update.id]).length ?? 0
}
