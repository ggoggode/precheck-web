const HAS_TIMEZONE = /(Z|[+-]\d{2}:?\d{2})$/

/**
 * 서버 시각 문자열을 Date로 바꾼다.
 * 3번은 UTC 시각을 시간대 표시 없이 준다 ("2026-11-13T00:18:28.700636"). 표시가 없으면 UTC로 읽는다.
 */
export function parseServerDate(value: string): Date {
  return new Date(HAS_TIMEZONE.test(value) ? value : `${value}Z`)
}

const DATE_TIME = new Intl.DateTimeFormat('ko-KR', {
  timeZone: 'Asia/Seoul',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
  hour12: false,
})

/** 한국 시각 "2026. 11. 13. 09:18" */
export function formatDateTime(date: Date): string {
  return DATE_TIME.format(date)
}

const DATE = new Intl.DateTimeFormat('ko-KR', { timeZone: 'Asia/Seoul', year: 'numeric', month: '2-digit', day: '2-digit' })

/** 한국 날짜 "2026. 11. 13." */
export function formatDate(date: Date): string {
  return DATE.format(date)
}

const SHORT_DATE_TIME = new Intl.DateTimeFormat('ko-KR', {
  timeZone: 'Asia/Seoul',
  month: '2-digit',
  day: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
  hour12: false,
})

/** 올해 안의 시각을 짧게 "11. 13. 09:18" */
export function formatShortDateTime(date: Date): string {
  return SHORT_DATE_TIME.format(date)
}

const DAY = 24 * 60 * 60 * 1000

/**
 * 날짜("2026-12-01")까지 남은 날. 오늘이면 0, 지났으면 음수.
 * 날짜만 있는 값은 한국 날짜로 보고 비교한다.
 */
export function daysUntil(date: string, now: Date = new Date()): number {
  const today = new Date(`${toKoreanDateKey(now)}T00:00:00Z`).getTime()
  const target = new Date(`${date.slice(0, 10)}T00:00:00Z`).getTime()
  return Math.round((target - today) / DAY)
}

/** 한국 날짜를 "2026-11-13" 꼴로 */
export function toKoreanDateKey(date: Date): string {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Seoul' }).format(date)
}
