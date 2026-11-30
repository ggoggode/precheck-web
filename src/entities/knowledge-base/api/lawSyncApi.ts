import { getJson, postJson } from '@/shared/api/http'
import { env } from '@/shared/config/env'

// 법령 최신화는 kb가 한다. 화면은 action(관리자 확인)을 거쳐 부른다 (담당자는 403).

export interface LawSyncJobDto {
  job_id: string
  /** queued, running, done, failed */
  status: string
  /** 진행 중이거나 실패했을 때의 단계: fetch, parse, chunk, embed */
  stage?: string | null
  chunk_count?: number | null
  /** 바뀐 조문 키 ("PIPA:26", "PIPA_DECREE:17-2"). 끝나기 전에는 null */
  changed_articles?: string[] | null
  error?: string | null
}

export function startLawSync(): Promise<LawSyncJobDto> {
  return postJson<LawSyncJobDto>(env.actionApiUrl, '/admin/laws/sync', {})
}

export function fetchLawSyncJob(jobId: string, signal?: AbortSignal): Promise<LawSyncJobDto> {
  return getJson<LawSyncJobDto>(env.actionApiUrl, `/admin/laws/sync/${encodeURIComponent(jobId)}`, undefined, signal)
}
