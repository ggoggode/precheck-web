import { describe, expect, it } from 'vitest'
import type { DocumentDto } from '../api/knowledgeBaseApi'
import { buildRegulationFeed, updateKindOf } from './updates'

const doc = (id: string, published: string, status: string, sourceType = 'guide'): DocumentDto => ({
  document_id: id,
  title: `문서 ${id}`,
  source_type: sourceType,
  law_area: 'pipa',
  version: id.split('@v')[1] ?? '',
  published_date: published,
  status,
})

describe('buildRegulationFeed', () => {
  const docs = [
    doc('GUIDE@v2024-11', '2024-11-01', 'superseded'),
    doc('GUIDE@v2025-07', '2025-07-01', 'current'),
    doc('PIPA@v2027-03-01', '2027-03-01', 'pending', 'law'),
    doc('QA@v2024-12', '2024-12-01', 'current', 'qa'),
  ]
  const feed = buildRegulationFeed(docs, '2026-11-22')

  it('현행·시행 예정 문서만 최신순으로 낸다', () => {
    expect(feed.updates.map((u) => u.id)).toEqual(['PIPA@v2027-03-01', 'GUIDE@v2025-07', 'QA@v2024-12'])
  })

  it('같은 문서의 앞 판이 있으면 대체한다고 적는다', () => {
    const guide = feed.updates.find((u) => u.id === 'GUIDE@v2025-07')
    expect(guide).toMatchObject({ base: 'GUIDE', kind: '안내서·지침', summary: '안내서 2025-07 판이 2024-11 판을 대체합니다.', meta: '현행 · 개인정보 보호법' })
    expect(feed.updates.find((u) => u.id === 'QA@v2024-12')?.summary).toBe('질의응답 2024-12 판이 지식베이스에 들어왔습니다.')
  })

  it('시행 예정 문서는 따로 모으고 요약에 시행 전이라고 적는다', () => {
    expect(feed.upcoming).toEqual([{ id: 'PIPA@v2027-03-01', title: '문서 PIPA@v2027-03-01', date: '2027-03-01' }])
    expect(feed.updates[0]).toMatchObject({ kind: '법령 개정', pending: true, summary: '법령 2027-03-01 판이 지식베이스에 들어왔습니다. 아직 시행 전입니다.' })
  })
})

describe('updateKindOf', () => {
  it('출처 종류를 업데이트 종류로 묶는다', () => {
    expect(['law', 'notice', 'guide', 'qa', 'decision', 'precedent'].map(updateKindOf)).toEqual([
      '법령 개정',
      '법령 개정',
      '안내서·지침',
      '안내서·지침',
      '처분·결정례',
      '처분·결정례',
    ])
  })
})
