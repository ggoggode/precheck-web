import type { AskQuestion } from './session'

/** 보기 질문이면 보기를 괄호로 붙인다 ("모름"은 뺀다) */
function questionLine(question: Pick<AskQuestion, 'text' | 'choices'>): string {
  const choices = question.choices?.filter((choice) => choice.value !== 'unknown').map((choice) => choice.label) ?? []
  return choices.length > 0 ? `${question.text} (${choices.join(' / ')})` : question.text
}

/**
 * 모르는 정보를 요청자에게 다시 물어볼 메신저 메시지.
 * 되묻기 질문이나 사내 판정이 물은 질문을 번호를 붙여 적는다.
 */
export function toAskMessage(requester: string | null, question: string, asks: Array<Pick<AskQuestion, 'text' | 'choices'>>): string {
  const greeting = requester ? `${requester}님, 문의하신 건 검토하려면 확인이 필요한 내용이 있어요.` : '문의하신 건 검토하려면 확인이 필요한 내용이 있어요.'
  return [greeting, '', `■ 문의: ${question}`, '■ 확인할 내용', ...asks.map((ask, index) => `${index + 1}. ${questionLine(ask)}`), '', '알려 주시면 이어서 검토하겠습니다.'].join('\n')
}
