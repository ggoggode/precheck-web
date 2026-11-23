import { describe, expect, it } from 'vitest'
import { bindingOf, documentBaseOf, toEvidence } from './evidence'

describe('toEvidence', () => {
  it('제목, 구속력, 출처 설명을 만든다', () => {
    expect(
      toEvidence({
        chunk_id: 'PIPA:17:1@v2023-09-15',
        text: '개인정보처리자는 ...',
        source_type: 'law',
        source_title: '개인정보 보호법',
        article: '제17조 제1항',
        effective_date: '2023-09-15',
        status: 'current',
      }),
    ).toEqual({
      id: 'PIPA:17:1@v2023-09-15',
      title: '개인정보 보호법 제17조 제1항',
      text: '개인정보처리자는 ...',
      binding: 'mandatory',
      meta: '법령 · 현행 · 2023-09-15 시행',
      outdated: false,
    })
  })

  it('구판·폐지 근거는 다시 확인할 것으로 표시하고, 모르는 출처는 이름 그대로 둔다', () => {
    const evidence = toEvidence({ chunk_id: 'X', text: '', source_type: 'memo', source_title: '사내 메모', status: 'superseded' })
    expect(evidence.outdated).toBe(true)
    expect(evidence.meta).toBe('memo · 구판')
  })
})

describe('bindingOf, documentBaseOf', () => {
  it('출처 종류로 구속력을 정한다', () => {
    expect(['law', 'notice', 'guide', 'qa'].map(bindingOf)).toEqual(['mandatory', 'mandatory', 'recommended', 'reference'])
  })

  it('근거 id에서 문서 부분만 뗀다', () => {
    expect(documentBaseOf('PIPA:17:1@v2023-09-15')).toBe('PIPA')
    expect(documentBaseOf('GUIDE_UNIFIED@v2025-07#위탁-제공')).toBe('GUIDE_UNIFIED')
    expect(documentBaseOf('QA@v2024-12')).toBe('QA')
  })
})
