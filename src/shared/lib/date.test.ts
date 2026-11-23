import { describe, expect, it } from 'vitest'
import { daysUntil, formatDate, formatDateTime, formatShortDateTime, parseServerDate } from './date'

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

describe('formatDate, formatShortDateTime', () => {
  it('한국 날짜와 짧은 시각을 보여준다', () => {
    const date = new Date('2026-11-13T16:05:00Z')
    expect(formatDate(date)).toBe('2026. 11. 14.')
    expect(formatShortDateTime(date)).toBe('11. 14. 01:05')
  })
})

describe('daysUntil', () => {
  const now = new Date('2026-11-22T03:00:00Z') // 한국 시각 11월 22일 12시

  it('한국 날짜 기준으로 남은 날을 센다', () => {
    expect(daysUntil('2026-11-22', now)).toBe(0)
    expect(daysUntil('2026-12-01', now)).toBe(9)
    expect(daysUntil('2026-11-20', now)).toBe(-2)
  })

  it('한국은 이미 다음 날이면 그 날짜로 본다', () => {
    expect(daysUntil('2026-11-23', new Date('2026-11-22T16:00:00Z'))).toBe(0)
  })
})
