import { describe, expect, it } from 'vitest'
import { toAskMessage } from './message'

describe('toAskMessage', () => {
  it('되물을 질문에 번호를 붙이고, 보기는 모름을 빼고 괄호로 적는다', () => {
    const text = toAskMessage('마케팅팀 홍길동', '제휴사에 넘겨도 되나요?', [
      {
        text: '상대방이 맡긴 일만 하나요?',
        choices: [
          { value: 'delegated_only', label: '맡긴 일만 함' },
          { value: 'own_use', label: '자기 용도로도 씀' },
          { value: 'unknown', label: '모름' },
        ],
      },
      { text: '상대 업체 이름이 무엇인가요?', choices: null },
    ])
    expect(text).toBe(
      [
        '마케팅팀 홍길동님, 문의하신 건 검토하려면 확인이 필요한 내용이 있어요.',
        '',
        '■ 문의: 제휴사에 넘겨도 되나요?',
        '■ 확인할 내용',
        '1. 상대방이 맡긴 일만 하나요? (맡긴 일만 함 / 자기 용도로도 씀)',
        '2. 상대 업체 이름이 무엇인가요?',
        '',
        '알려 주시면 이어서 검토하겠습니다.',
      ].join('\n'),
    )
  })

  it('요청자를 모르면 인사 없이 시작한다', () => {
    expect(toAskMessage(null, '질문', [{ text: '출처는?', choices: null }]).startsWith('문의하신 건 검토하려면')).toBe(true)
  })
})
