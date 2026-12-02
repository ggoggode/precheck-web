import { describe, expect, it } from 'vitest'
import { toReplyMessage } from './message'

describe('toReplyMessage', () => {
  it('요청자, 문의, 결과와 뜻, 진행 조건, 이유 순서로 적는다', () => {
    const text = toReplyMessage({
      requester: '마케팅팀 홍길동',
      question: '제휴사에 당첨자 정보를 넘겨도 되나요?',
      verdict: '조건부 가능',
      actions: ['별도 동의 받기', '계약에 제공 조항 추가'],
      issues: [
        { issue: '제3자 제공', verdict: '조건부 가능', reason: '동의가 필요하다.' },
        { issue: '위탁', verdict: '가능', reason: '등록된 수탁사다.' },
      ],
    })
    expect(text).toBe(
      [
        '마케팅팀 홍길동님, 문의하신 건 검토 결과 공유드려요.',
        '',
        '■ 문의: 제휴사에 당첨자 정보를 넘겨도 되나요?',
        '■ 결과: 조건부 가능 (바로 진행하기는 어렵고, 아래 조건을 먼저 갖추면 진행할 수 있어요.)',
        '',
        '■ 진행 조건 (모두 갖추면 진행 가능)',
        '1. 별도 동의 받기',
        '2. 계약에 제공 조항 추가',
        '',
        '■ 이유',
        '- 제3자 제공: 동의가 필요하다.',
        '',
        '궁금한 점이 있으시면 편하게 말씀해 주세요.',
      ].join('\n'),
    )
  })

  it('요청자를 모르면 인사만 하고, 가능인데 할 일이 없으면 그렇게 적는다', () => {
    const text = toReplyMessage({ requester: null, question: '질문', verdict: '가능', actions: [], issues: [] })
    expect(text.startsWith('문의하신 건 검토 결과 공유드려요.')).toBe(true)
    expect(text).toContain('추가로 하실 일은 없어요.')
    expect(text).not.toContain('■ 이유')
  })
})
