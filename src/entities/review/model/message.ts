import { VERDICT_MEANING, type Verdict } from './verdict'

/** 메신저 답변에 넣을 쟁점 하나 */
export interface MessageIssue {
  issue: string
  verdict: string | null
  reason: string
}

interface ReplyInput {
  /** "마케팅팀 홍길동". 모르면 null */
  requester: string | null
  question: string
  verdict: Verdict
  /** 진행하려면 해야 할 일 */
  actions: string[]
  issues: MessageIssue[]
}

const ACTION_HEADING: Record<Verdict, string> = {
  가능: '진행하면서 챙길 일',
  '조건부 가능': '진행 조건 (모두 갖추면 진행 가능)',
  불가: '진행하려면 바꿔야 할 것',
  '판단 불가': '판단하려면 확인할 것',
}

/**
 * 사내 메신저로 요청자에게 보낼 짧은 답변. 판정과 그 뜻, 해야 할 일, 이유 순서로 적는다.
 * 3번이 만든 내부 회신문보다 짧게, 바로 붙여 넣을 수 있게 만든다.
 */
export function toReplyMessage({ requester, question, verdict, actions, issues }: ReplyInput): string {
  const lines = [requester ? `${requester}님, 문의하신 건 검토 결과 공유드려요.` : '문의하신 건 검토 결과 공유드려요.', '', `■ 문의: ${question}`, `■ 결과: ${verdict} (${VERDICT_MEANING[verdict]})`]
  if (actions.length > 0) {
    lines.push('', `■ ${ACTION_HEADING[verdict]}`, ...actions.map((action, index) => `${index + 1}. ${action}`))
  } else if (verdict === '가능') {
    lines.push('', '추가로 하실 일은 없어요.')
  }
  const reasons = issues.filter((issue) => issue.reason && issue.verdict !== '가능')
  if (reasons.length > 0) {
    lines.push('', '■ 이유', ...reasons.map((issue) => `- ${issue.issue}: ${issue.reason}`))
  }
  lines.push('', '궁금한 점이 있으시면 편하게 말씀해 주세요.')
  return lines.join('\n')
}
