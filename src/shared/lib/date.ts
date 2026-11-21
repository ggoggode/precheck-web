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
