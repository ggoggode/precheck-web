import { useQueries } from '@tanstack/react-query'
import { ApiError } from '@/shared/api/http'
import { fetchChunk } from '../api/knowledgeBaseApi'
import { toEvidence, type Evidence } from '../model/evidence'

/** 근거를 하나씩 불러온 결과. 1번에 없거나 못 불러오면 evidence가 null이다 */
export interface EvidenceLoad {
  id: string
  evidence: Evidence | null
  isPending: boolean
  /** 1번에 없는 근거 (404) */
  notFound: boolean
}

/** 근거 id 목록의 원문. 근거는 바뀌지 않으므로 한 번 받으면 다시 부르지 않는다 */
export function useEvidences(ids: string[]): EvidenceLoad[] {
  const results = useQueries({
    queries: ids.map((id) => ({
      queryKey: ['evidence', id] as const,
      queryFn: ({ signal }: { signal: AbortSignal }) => fetchChunk(id, signal),
      select: toEvidence,
      staleTime: Infinity,
      retry: (count: number, error: Error) => !(error instanceof ApiError && error.status === 404) && count < 1,
    })),
  })
  return results.map((result, index) => ({
    id: ids[index],
    evidence: result.data ?? null,
    isPending: result.isPending,
    notFound: result.error instanceof ApiError && result.error.status === 404,
  }))
}
