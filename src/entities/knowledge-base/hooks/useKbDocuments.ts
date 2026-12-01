import { useQuery } from '@tanstack/react-query'
import { fetchDocuments } from '../api/knowledgeBaseApi'

/** 지식베이스 문서 목록 (판별). 규정 업데이트와 같은 자료를 그대로 쓴다 */
export function useKbDocuments() {
  return useQuery({
    queryKey: ['knowledge-base', 'documents'],
    queryFn: ({ signal }) => fetchDocuments(signal),
    staleTime: 5 * 60 * 1000,
  })
}
