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

/**
 * 판정이 무슨 뜻인지 한 줄로. 판정 이름만으로는 무엇을 해야 하는지 와닿지 않아서 함께 보여준다.
 * 조건부 가능은 "조건(해야 할 일)을 먼저 갖춰야 진행할 수 있다"는 뜻이다.
 */
export const VERDICT_MEANING: Record<Verdict, string> = {
  가능: '지금 조건 그대로 진행해도 됩니다.',
  '조건부 가능': '바로 진행하면 안 되고, 아래 조건을 먼저 갖추면 진행할 수 있습니다.',
  불가: '지금 방식으로는 진행할 수 없습니다. 방식을 바꾸거나 담당자와 상의해야 합니다.',
  '판단 불가': '정보나 근거가 모자라 판단하지 못했습니다. 아래 항목을 확인한 뒤 다시 검토해 주세요.',
}
