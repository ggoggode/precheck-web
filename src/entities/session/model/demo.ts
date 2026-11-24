import type { FollowupDto, QuestionStepDto, SlotsDto, ValidatedStepDto } from '../api/sessionApi'

// 2번에 닿지 않을 때 흐름을 보여주는 데모 응답. 실제 판정이 아니다.
// 판정 내용(쟁점, 해야 할 일, 회신문)은 review 슬라이스의 데모 이력과 맞춘다.

export const DEMO_SESSION_PREFIX = 'demo_'

export function isDemoSession(sessionId: string): boolean {
  return sessionId.startsWith(DEMO_SESSION_PREFIX)
}

const slots: SlotsDto = {
  issue_type: ['제공/위탁', '마케팅'],
  data_origin: 'our_member',
  counterparty: 'domestic_vendor',
  counterparty_use: null,
  purpose: 'event',
  data_items: 'general',
  storage: null,
  counterparty_name: null,
  sub_vendor_name: null,
  storage_location: null,
  ai_training: null,
  purpose_detail: null,
  counterparty_relation: null,
  law_area: ['pipa', 'network'],
}

export function demoQuestionStep(sessionId: string): QuestionStepDto {
  return {
    session_id: sessionId,
    type: 'question',
    slots,
    questions: [
      {
        slot: 'counterparty_use',
        text: '상대방이 우리가 맡긴 일만 하나요, 자기 마케팅에도 쓰나요?',
        options: [
          { value: 'delegated_only', label: '맡긴 일만 함' },
          { value: 'own_use', label: '자기 용도로도 씀' },
          { value: 'unknown', label: '모름' },
        ],
      },
      { slot: 'counterparty_name', text: '상대 업체(또는 판매자) 이름이 무엇인가요?', input: 'text', placeholder: '예: B고객센터, 판매자X' },
    ],
  }
}

export function demoValidatedStep(sessionId: string): ValidatedStepDto {
  return {
    session_id: sessionId,
    type: 'validated',
    slots,
    labeled: [
      { chunk_id: 'PIPA:17:1@v2023-09-15', text: '', source_type: 'law', source_title: '개인정보 보호법', status: 'current' },
      { chunk_id: 'PIPA:26:1@v2023-09-15', text: '', source_type: 'law', source_title: '개인정보 보호법', status: 'current' },
      { chunk_id: 'NET:50:1@v2024-01-01', text: '', source_type: 'law', source_title: '정보통신망법', status: 'current' },
    ],
    verdict: {
      type: 'result',
      verdict: '조건부 가능',
      per_issue: [
        { issue: '위탁', verdict: '가능' },
        { issue: '제3자 제공', verdict: '조건부 가능' },
        { issue: '광고성 정보', verdict: '조건부 가능' },
      ],
      actions: [
        { step: 1, text: '회원 대상 제3자 제공 별도 동의 수집' },
        { step: 2, text: '제휴 계약에 제공 조항 추가' },
        { step: 3, text: '문자 발송 대상을 광고 수신 동의 회원으로 한정' },
      ],
    },
  }
}

/** 2번에 닿지 않을 때의 추가 질의응답 데모 답. 실제 답이 아니다 */
export function demoFollowup(sessionId: string, question: string): FollowupDto {
  const changesFacts = /해외|국외|민감|건강|주민|학습|재위탁|다른 업체/.test(question)
  return {
    session_id: sessionId,
    answer: changesFacts
      ? '질문하신 내용은 처음 검토한 조건과 달라서 판정이 바뀔 수 있습니다. 바뀐 내용을 넣어 다시 검토해 주세요.'
      : '데모 답변입니다. 판정에 쓴 근거 기준으로 보면, 진행 조건을 모두 갖춘 뒤 진행하시면 됩니다. 실제 서버에 연결하면 근거를 들어 답합니다.',
    evidences: [{ chunk_id: 'PIPA:17:1@v2024-03-15', source_title: '개인정보 보호법', article: '제17조 제1항', binding: 'mandatory' }],
    needs_rereview: changesFacts,
    rereview_reason: changesFacts ? '처음 검토와 다른 사실이 질문에 들어 있습니다.' : null,
  }
}
