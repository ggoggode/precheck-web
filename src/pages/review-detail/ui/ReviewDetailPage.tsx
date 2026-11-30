import type { ReactNode } from 'react'
import { Link, useNavigate } from '@tanstack/react-router'
import { ArrowLeft } from 'lucide-react'
import { ConditionsCard, evidenceIdsOf, isVerdict, toReplyMessage, useSessionReview, type ReviewDetail } from '@/entities/review'
import { requesterOf, useReviewRecord, useReviewRecordsError, type ReviewRecord } from '@/entities/review-request'
import { useCurrentUser } from '@/entities/user'
import { MemoPanel } from '@/features/add-memo'
import { FollowupPanel } from '@/features/ask-followup'
import { MESSENGER_REPLY_KIND, ReplyMessageCard } from '@/features/compose-reply'
import { ProcessPanel } from '@/features/save-process'
import { ConfirmRequestPanel } from '@/features/request-confirm'
import { Button } from '@/shared/ui/button'
import { LoadError } from '@/shared/ui/load-error'
import { Skeleton } from '@/shared/ui/skeleton'
import { ResultTabs } from './ResultTabs'
import { ReviewSummary } from './ReviewSummary'
import { SimilarReviews } from './SimilarReviews'

/** 검토 한 건의 상세. 담당자는 AI 판정을 확인하고 처리 상태·최종 판정·메모를 남긴다 (직원 기능을 켜면 직원은 확인을 요청한다) */
export function ReviewDetailPage({ sessionId }: { sessionId: string }) {
  const { isManager } = useCurrentUser()
  const review = useSessionReview(sessionId)
  const record = useReviewRecord(sessionId)
  const backLabel = isManager ? '검토함' : '내 검토'

  const back = (
    <Link to="/history" className="inline-flex items-center gap-1 self-start text-sm text-muted-foreground hover:text-foreground">
      <ArrowLeft className="size-4" aria-hidden />
      {backLabel}
    </Link>
  )

  if (review.isPending) {
    return (
      <div className="flex flex-col gap-4">
        {back}
        <Skeleton className="h-36 w-full" />
        <Skeleton className="h-72 w-full" />
      </div>
    )
  }

  const detail = review.data ?? null
  if (!detail && !record) {
    return (
      <div className="flex flex-col gap-4">
        {back}
        {review.isError ? (
          <LoadError what="검토 내용" hint="판정 서버가 켜져 있는지 확인해 주세요." onRetry={() => review.refetch()} />
        ) : (
          <div className="flex flex-col items-center gap-3 rounded-xl border border-dashed py-14 text-center">
            <p className="font-medium">이 검토를 찾을 수 없습니다</p>
            <p className="text-sm text-muted-foreground">주소가 잘못됐거나 판정 서버에 기록이 없습니다.</p>
            <Button asChild>
              <Link to="/history">{backLabel}으로</Link>
            </Button>
          </div>
        )}
      </div>
    )
  }

  return <DetailBody sessionId={sessionId} detail={detail} record={record} isManager={isManager} back={back} loadFailed={review.isError} onRetry={() => review.refetch()} />
}

interface DetailBodyProps {
  sessionId: string
  /** 3번 기록. 3번에 닿지 못했거나 기록이 없으면 null (이 브라우저의 기록만 있다) */
  detail: ReviewDetail | null
  record: ReviewRecord | null
  isManager: boolean
  back: ReactNode
  loadFailed: boolean
  onRetry: () => void
}

function DetailBody({ sessionId, detail, record, isManager, back, loadFailed, onRetry }: DetailBodyProps) {
  const navigate = useNavigate()
  const entry = detail?.entry
  const aiVerdict = entry?.outcome.kind === 'verdict' ? entry.outcome.verdict : null
  // 이 브라우저에 기록이 없을 때 메모·요청과 함께 새로 만들 내용
  const seed = { question: entry?.question ?? record?.question ?? '', createdAt: entry?.createdAt.toISOString() ?? record?.createdAt ?? '' }
  const request = record?.request ?? null
  const edited = record?.editedDocuments ?? {}
  const reply = edited.reply ?? detail?.documents.find((doc) => doc.kind === 'reply')?.text ?? null
  const demo = record?.demo || sessionId.startsWith('demo_')
  // 담당자가 최종 판정을 정했으면 그 판정 기준으로 조건을 보여준다
  const process = record?.process ?? null
  const finalVerdict = isVerdict(process?.finalVerdict) ? process.finalVerdict : null
  const shownVerdict = finalVerdict ?? aiVerdict
  // 처리 상태·메모는 3번에서 따로 받는다. 받지 못하면 저장된 값이 답변 대기·메모 없음으로 보이므로 알린다
  const savedRecords = useReviewRecordsError()

  return (
    <div className="flex flex-col gap-5">
      {back}
      {demo && <p className="rounded-lg border border-amber-300 bg-amber-50 p-3 text-sm text-amber-950">데모 데이터로 만든 검토입니다. 실제 판정이 아닙니다.</p>}
      {loadFailed && <LoadError what="판정 서버의 기록" hint="이 브라우저에 남은 내용만 보입니다." onRetry={onRetry} />}
      {!loadFailed && !demo && savedRecords.failed && <LoadError what="저장된 검토 상태와 메모" hint="판정 서버가 켜져 있는지 확인해 주세요." onRetry={savedRecords.retry} />}

      <ReviewSummary detail={detail} record={record} />

      {/* 판정 이름만으로는 무엇을 해야 할지 와닿지 않는다. 진행 조건(해야 할 일)을 탭 밖 맨 앞에 둔다 */}
      {detail && shownVerdict && (
        <ConditionsCard verdict={shownVerdict} actions={detail.actions.map((action) => action.text)} issues={detail.issues} missing={detail.missing} />
      )}

      {/* 검토 결과를 먼저 다 읽는다: 쟁점별 판정, 회신문, 근거, 확정 조건 */}
      {detail ? (
        <ResultTabs sessionId={sessionId} detail={detail} seed={seed} edited={edited} canEdit={isManager} />
      ) : (
        <p className="rounded-xl border border-dashed p-6 text-sm text-muted-foreground">판정 서버에 이 검토의 판정 내용이 없습니다. 사내 판정 연동이 꺼져 있었거나 서버에 닿지 못했을 수 있습니다.</p>
      )}

      {/* 같은 업체·쟁점의 지난 판정. 최종 판정을 정하기 전에 참고한다 (개정 전 기준이면 표시) */}
      {isManager && entry && entry.outcome.kind === 'verdict' && <SimilarReviews current={entry} />}

      {/* 판정 결과에 대해 더 묻는다. 판정을 바꿀 새 사실이 나오면 그 내용으로 새 검토를 시작한다 */}
      {isManager && detail && aiVerdict && (
        <FollowupPanel
          sessionId={sessionId}
          context={{
            question: seed.question,
            verdict: aiVerdict,
            issues: detail.issues.map((issue) => ({ issue: issue.issue, verdict: issue.verdict, reason: issue.reason })),
            actions: detail.actions.map((action) => action.text),
            evidence_ids: evidenceIdsOf(detail),
          }}
          onRereview={(draft) => navigate({ to: '/', search: { draft } })}
        />
      )}

      {!isManager && detail && entry?.outcome.kind === 'verdict' && <ConfirmRequestPanel sessionId={sessionId} seed={seed} request={request} process={process} aiVerdict={aiVerdict} />}

      {/* 결과를 다 본 뒤 마지막에 담당자가 적는 것: 담당자 확인(검토 상태·최종 판정) → 메신저 답변, 옆에 메모 */}
      {isManager && (
        <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_18rem]">
          <div className="flex min-w-0 flex-col gap-5">
            <ProcessPanel sessionId={sessionId} seed={seed} process={process} request={request} aiVerdict={aiVerdict} reply={reply} />
            {/* 사내 메신저로 물어본 요청자에게 보낼 답변. 최종 판정 기준으로 초안을 만든다 */}
            {detail && shownVerdict && (
              <ReplyMessageCard
                sessionId={sessionId}
                seed={seed}
                draft={toReplyMessage({
                  requester: requesterOf(record),
                  question: seed.question,
                  verdict: shownVerdict,
                  actions: detail.actions.map((action) => action.text),
                  issues: detail.issues,
                })}
                edited={edited[MESSENGER_REPLY_KIND]}
              />
            )}
          </div>
          <MemoPanel sessionId={sessionId} seed={seed} memos={record?.memos ?? []} />
        </div>
      )}
    </div>
  )
}
