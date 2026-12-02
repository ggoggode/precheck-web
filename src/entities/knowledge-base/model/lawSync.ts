import type { LawSyncJobDto } from '../api/lawSyncApi'

/** 최신화 대상 법령. kb에 등록된 법령 전체다 */
export const LAW_SYNC_TARGETS = ['개인정보 보호법', '개인정보 보호법 시행령', '정보통신망법'] as const

export type LawSyncStatus = 'queued' | 'running' | 'done' | 'failed'

export interface LawSyncJob {
  id: string
  status: LawSyncStatus
  stage: string | null
  chunkCount: number | null
  changedArticles: string[]
  error: string | null
}

const STATUSES: readonly string[] = ['queued', 'running', 'done', 'failed']

export function toLawSyncJob(dto: LawSyncJobDto): LawSyncJob {
  return {
    id: dto.job_id,
    // 모르는 상태는 진행 중으로 보고 계속 확인한다
    status: (STATUSES.includes(dto.status) ? dto.status : 'running') as LawSyncStatus,
    stage: dto.stage ?? null,
    chunkCount: dto.chunk_count ?? null,
    changedArticles: dto.changed_articles ?? [],
    error: dto.error ?? null,
  }
}

export function isLawSyncFinished(status: LawSyncStatus): boolean {
  return status === 'done' || status === 'failed'
}

const STAGE_LABEL: Record<string, string> = {
  fetch: '국가법령정보센터에서 법령을 받아오는 중',
  parse: '조문을 정리하는 중',
  chunk: '조문을 정리하는 중',
  embed: '규정 자료에 반영하는 중',
}

const LAW_LABEL: Record<string, string> = {
  PIPA: '개인정보 보호법',
  PIPA_DECREE: '개인정보 보호법 시행령',
  NETWORK_ACT: '정보통신망법',
}

/** "17-2" → "제17조의2" */
function articleNo(no: string): string {
  const [main, sub] = no.split('-')
  return `제${main}조${sub ? `의${sub}` : ''}`
}

/** 조문 키 → 사람이 읽는 이름. "PIPA:26" → "개인정보 보호법 제26조", "PIPA:26:1" → "… 제26조 제1항". 모르는 형식은 그대로 */
export function articleLabel(key: string): string {
  const [law, article, paragraph] = key.split(':')
  const name = LAW_LABEL[law]
  if (!name || !article || !/^\d+(-\d+)?$/.test(article)) return key
  return `${name} ${articleNo(article)}${paragraph && /^\d+$/.test(paragraph) ? ` 제${paragraph}항` : ''}`
}

/** 진행 상태 한 줄 */
export function lawSyncMessage(job: LawSyncJob): string {
  if (job.status === 'queued') return '최신화를 준비하고 있어요.'
  if (job.status === 'running') return `${STAGE_LABEL[job.stage ?? ''] ?? '법령을 최신화하는 중'}이에요.`
  if (job.status === 'failed') return '최신화를 마치지 못했어요. 기존 규정 자료는 그대로 유지돼요.'
  if (job.changedArticles.length === 0) return '모든 법령이 이미 최신이에요. 바뀐 조문이 없어요.'
  return `조문 ${job.changedArticles.length}개가 바뀌어 규정 자료에 반영했어요.`
}
