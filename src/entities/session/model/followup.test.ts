import { describe, expect, it } from 'vitest'
import type { FollowupDto } from '../api/sessionApi'
import { MAX_FOLLOWUP_HISTORY, toFollowupRequest, toFollowupTurn, toRereviewDraft, type FollowupTurn } from './followup'

const dto: FollowupDto = {
  session_id: 'sess_1',
  answer: '광고 표시를 넣어야 합니다.',
  evidences: [
    { chunk_id: 'PIPA:17:1', source_title: '개인정보 보호법', article: '제17조 제1항', binding: 'mandatory' },
    { chunk_id: 'INT:1', source_title: '사내 규정', article: null, binding: 'internal' },
  ],
  needs_rereview: false,
  rereview_reason: '무시',
}

const context = { question: '처음 질문', verdict: '조건부 가능', issues: [], actions: [], evidence_ids: ['PIPA:17:1'] }

describe('toFollowupTurn', () => {
  it('근거 제목을 만들고 모르는 구속력은 참고로 본다', () => {
    const turn = toFollowupTurn(dto, '문구는요?', new Date('2026-11-24T05:00:00Z'), false)
    expect(turn.evidences).toEqual([
      { chunkId: 'PIPA:17:1', title: '개인정보 보호법 제17조 제1항', binding: 'mandatory' },
      { chunkId: 'INT:1', title: '사내 규정', binding: 'reference' },
    ])
    expect(turn.askedAt).toBe('2026-11-24T05:00:00.000Z')
  })

  it('다시 검토할 필요가 없으면 이유를 버린다', () => {
    expect(toFollowupTurn(dto, 'q', new Date(), false).rereviewReason).toBeNull()
    const flagged = toFollowupTurn({ ...dto, needs_rereview: true, rereview_reason: '해외 보관' }, 'q', new Date(), false)
    expect(flagged.needsRereview).toBe(true)
    expect(flagged.rereviewReason).toBe('해외 보관')
  })
})

describe('toFollowupRequest', () => {
  it('앞선 질의응답은 최근 것만 질문·답으로 보낸다', () => {
    const history = Array.from({ length: MAX_FOLLOWUP_HISTORY + 2 }, (_, i) => toFollowupTurn({ ...dto, answer: `답${i}` }, `질문${i}`, new Date(), false))
    const body = toFollowupRequest('새 질문', history as FollowupTurn[], context)
    expect(body.history).toHaveLength(MAX_FOLLOWUP_HISTORY)
    expect(body.history[0]).toEqual({ question: '질문2', answer: '답2' })
    expect(body.context).toBe(context)
  })

  it('다시 검토하라고 한 질의응답은 맥락에서 뺀다', () => {
    const normal = toFollowupTurn(dto, '순서는요?', new Date(), false)
    const branched = toFollowupTurn({ ...dto, needs_rereview: true, rereview_reason: '목적 변경' }, '홍보에도 쓴대요', new Date(), false)
    expect(toFollowupRequest('설명은요?', [normal, branched], context).history).toEqual([{ question: '순서는요?', answer: dto.answer }])
  })
})

describe('toRereviewDraft', () => {
  it('처음 질문 뒤에 새로 알게 된 내용을 붙인다', () => {
    expect(toRereviewDraft(' 처음 질문 ', ' 해외 서버에 둬요 ')).toBe('처음 질문\n\n추가로 확인된 내용: 해외 서버에 둬요')
  })
})