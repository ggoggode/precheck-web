import { describe, expect, it } from 'vitest'
import { articleLabel, isLawSyncFinished, lawSyncMessage, toLawSyncJob } from './lawSync'

const done = (changed: string[]) => toLawSyncJob({ job_id: 'job_1', status: 'done', chunk_count: 396, changed_articles: changed })

describe('articleLabel', () => {
  it('조문 키를 법령 이름과 조·항으로 바꾼다', () => {
    expect(articleLabel('PIPA:26')).toBe('개인정보 보호법 제26조')
    expect(articleLabel('PIPA:26:1')).toBe('개인정보 보호법 제26조 제1항')
    expect(articleLabel('PIPA_DECREE:17-2')).toBe('개인정보 보호법 시행령 제17조의2')
    expect(articleLabel('NETWORK_ACT:50-3')).toBe('정보통신망법 제50조의3')
  })

  it('모르는 형식은 그대로 둔다', () => {
    for (const key of ['GUIDE:1', 'PIPA', 'PIPA:부칙', '']) expect(articleLabel(key)).toBe(key)
  })
})

describe('lawSyncMessage', () => {
  it('끝난 결과는 바뀐 조문 수로 알려준다', () => {
    expect(lawSyncMessage(done([]))).toContain('이미 최신')
    expect(lawSyncMessage(done(['PIPA:26', 'PIPA:22']))).toContain('조문 2개')
  })

  it('진행 중이면 단계를 알려준다', () => {
    expect(lawSyncMessage(toLawSyncJob({ job_id: 'job_1', status: 'running', stage: 'fetch' }))).toContain('받아오는 중')
    expect(lawSyncMessage(toLawSyncJob({ job_id: 'job_1', status: 'queued' }))).toContain('준비')
  })

  it('실패하면 지식베이스가 그대로라고 알려준다', () => {
    expect(lawSyncMessage(toLawSyncJob({ job_id: 'job_1', status: 'failed', stage: 'fetch', error: 'x' }))).toContain('그대로')
  })
})

describe('toLawSyncJob', () => {
  it('모르는 상태는 진행 중으로 보고, 끝난 상태만 끝났다고 본다', () => {
    expect(toLawSyncJob({ job_id: 'job_1', status: 'weird' }).status).toBe('running')
    expect(isLawSyncFinished('done')).toBe(true)
    expect(isLawSyncFinished('failed')).toBe(true)
    expect(isLawSyncFinished('running')).toBe(false)
  })
})
