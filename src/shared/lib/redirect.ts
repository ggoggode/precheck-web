/**
 * 로그인 뒤 돌아갈 주소. 같은 사이트 안의 경로만 받는다.
 * "//다른사이트"나 "https://..."처럼 밖으로 나가는 주소, 로그인 화면 자신은 첫 화면("/")으로 바꾼다.
 */
export function safeRedirect(value: string | undefined | null): string {
  if (!value || !value.startsWith('/') || value.startsWith('//') || value.startsWith('/\\')) return '/'
  if (value === '/login' || value.startsWith('/login?') || value.startsWith('/login/')) return '/'
  return value
}
