import { describe, expect, it } from 'vitest'
import { formatDateTime, parseServerDate } from './date'

describe('parseServerDate', () => {
  it('시간대 표시가 없으면 UTC로 읽는다', () => {
    expect(parseServerDate('2026-11-13T00:18:28').toISOString()).toBe('2026-11-13T00:18:28.000Z')
  })

  it('시간대 표시가 있으면 그대로 따른다', () => {
    expect(parseServerDate('2026-11-13T09:18:28+09:00').toISOString()).toBe('2026-11-13T00:18:28.000Z')
    expect(parseServerDate('2026-11-13T00:18:28Z').toISOString()).toBe('2026-11-13T00:18:28.000Z')
  })
})

describe('formatDateTime', () => {
  it('한국 시각으로 보여준다', () => {
    expect(formatDateTime(new Date('2026-11-13T00:18:28Z'))).toBe('2026. 11. 13. 09:18')
  })
})
