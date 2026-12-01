import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useEffect } from 'react'
import { fetchLawSyncJob, startLawSync } from '../api/lawSyncApi'
import { isLawSyncFinished, toLawSyncJob } from '../model/lawSync'

const DOCUMENTS_KEY = ['knowledge-base', 'documents'] as const
// 진행 상태를 다시 확인하는 간격. 법령 3개를 받아 반영하는 데 보통 수십 초 걸린다
const POLL_MS = 2000

export function useStartLawSync() {
  return useMutation({ mutationFn: async () => toLawSyncJob(await startLawSync()) })
}

/** 최신화 진행 상태. 끝날 때까지 다시 확인하고, 끝나면 문서 목록(규정 업데이트)을 다시 받는다 */
export function useLawSyncJob(jobId: string | null) {
  const client = useQueryClient()
  const query = useQuery({
    queryKey: ['knowledge-base', 'law-sync', jobId],
    queryFn: async ({ signal }) => toLawSyncJob(await fetchLawSyncJob(jobId as string, signal)),
    enabled: jobId !== null,
    refetchInterval: (q) => (q.state.data && isLawSyncFinished(q.state.data.status) ? false : POLL_MS),
  })
  const finished = query.data?.status === 'done'
  useEffect(() => {
    if (finished) void client.invalidateQueries({ queryKey: DOCUMENTS_KEY })
  }, [finished, client])
  return query
}
