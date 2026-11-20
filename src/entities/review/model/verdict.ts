/** 3번이 내는 판정 4종. 서버가 한글 값을 그대로 준다 */
export const VERDICTS = ['가능', '조건부 가능', '불가', '판단 불가'] as const
export type Verdict = (typeof VERDICTS)[number]

export function isVerdict(value: unknown): value is Verdict {
  return typeof value === 'string' && (VERDICTS as readonly string[]).includes(value)
}

/** 화면에서 판정을 구분하는 색 계열 */
export type VerdictTone = 'positive' | 'caution' | 'negative' | 'neutral'

// Record라서 판정이 추가되면 여기서 컴파일 에러가 난다
export const VERDICT_TONE: Record<Verdict, VerdictTone> = {
  가능: 'positive',
  '조건부 가능': 'caution',
  불가: 'negative',
  '판단 불가': 'neutral',
}
