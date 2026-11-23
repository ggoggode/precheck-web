import { createLocalStore } from '@/shared/lib/local-store'
import type { LogDetailDto } from './historyApi'

// 2번에 닿지 않아 데모로 진행한 검토는 3번 이력에 남지 않는다.
// 상세 화면을 열 수 있게 이 브라우저에 3번 이력과 같은 모양으로 둔다. 실제 판정이 아니다.

type DemoReviews = Record<string, LogDetailDto>

const isDemoReviews = (value: unknown): value is DemoReviews => typeof value === 'object' && value !== null && !Array.isArray(value)

const store = createLocalStore<DemoReviews>('precheck.demoReviews.v1', {}, isDemoReviews)

export function readDemoReview(sessionId: string): LogDetailDto | null {
  return store.get()[sessionId] ?? null
}

/** 데모 검토 한 건을 남긴다. 판정 내용은 session 슬라이스의 데모 판정과 같다 */
export function saveDemoReview(sessionId: string, question: string, counterpartyName: string | null) {
  const name = counterpartyName?.trim() || 'B고객센터'
  const issues = [
    { issue: '위탁', verdict: '가능', reason: '이벤트 운영 대행은 등록된 수탁사가 맡긴 범위 안에서 처리합니다.' },
    { issue: '제3자 제공', verdict: '조건부 가능', reason: `${name}가 당첨자 정보를 자기 마케팅에도 쓰므로 위탁이 아니라 제공입니다. 별도 동의가 필요합니다.` },
    { issue: '광고성 정보', verdict: '조건부 가능', reason: '이벤트 홍보 문자는 광고성 정보라서 수신에 동의한 회원에게만 보낼 수 있습니다.' },
  ]
  const detail: LogDetailDto = {
    id: -Date.now(),
    session_id: sessionId,
    question,
    response_type: 'result',
    verdict: '조건부 가능',
    issues: issues.map((i) => i.issue),
    internal_enabled: true,
    created_at: new Date().toISOString(),
    counterparty_name: name,
    sub_vendor_name: null,
    per_issue: issues,
    slots: { our_role: 'controller', data_source: 'our_member', counterparty: 'domestic_vendor', counterparty_name: name, purpose: 'event', data_items: 'general' },
    classification: { obligations: ['제3자 제공 동의', '광고성 정보 수신 동의'] },
    lookups: [],
    response: {
      type: 'result',
      per_issue: [
        { ...issues[0], internal: { '수탁사 등록': '등록됨' }, evidence_ids: ['PIPA:26:1@v2023-09-15'] },
        { ...issues[1], internal: { '제공 동의': '없음' }, evidence_ids: ['PIPA:17:1@v2023-09-15'] },
        { ...issues[2], internal: { '광고 수신 동의': '일부 회원만 동의' }, evidence_ids: ['NET:50:1@v2024-01-01'] },
      ],
      actions: [
        { step: 1, text: '회원에게 제공받는 자·목적·항목을 알리고 제3자 제공 별도 동의를 받는다', evidence_ids: ['PIPA:17:1@v2023-09-15'] },
        { step: 2, text: `${name} 제휴 계약에 제공 조항을 추가한다`, evidence_ids: [] },
        { step: 3, text: '문자 발송 대상을 광고 수신에 동의한 회원으로 한정한다', evidence_ids: ['NET:50:1@v2024-01-01'] },
      ],
      documents: {
        reply: `안녕하세요, 개인정보 담당자입니다.\n\n요청하신 "${question}" 건은 조건부 가능으로 검토했습니다.\n\n${name}가 당첨자 정보를 자기 마케팅에도 쓰기 때문에 위탁이 아니라 제3자 제공에 해당합니다. 진행 전에 아래를 처리해 주세요.\n1. 회원에게 제공받는 자·목적·항목을 알리고 별도 동의를 받아 주세요.\n2. ${name} 제휴 계약에 제공 조항을 추가해 주세요.\n3. 홍보 문자는 광고 수신에 동의한 회원에게만 보내 주세요.`,
      },
      branches: [],
      warnings: ['데모 데이터로 만든 판정입니다. 실제 사내 현황과 대조하지 않았습니다.'],
    },
  }
  store.set((prev) => ({ ...prev, [sessionId]: detail }))
}
