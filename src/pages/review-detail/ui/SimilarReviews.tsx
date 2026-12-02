import { useMemo } from 'react'
import { Link } from '@tanstack/react-router'
import { History, TriangleAlert } from 'lucide-react'
import { documentBaseOf, newerVersionsSince, useRegulationFeed, type RegulationUpdate } from '@/entities/knowledge-base'
import { evidenceIdsOf, isVerdict, latestPerSession, useHistory, useHistoryDetails, VerdictBadge, type HistoryEntry } from '@/entities/review'
import { useReviewRecords, type ReviewRecord } from '@/entities/review-request'
import { formatDate } from '@/shared/lib/date'
import { findSimilarReviews, type SimilarReview } from '../model/similar'

// 지난 검토를 찾아볼 최근 이력 수
const HISTORY_SCAN = 200

/**
 * 같은 업체·쟁점을 다룬 지난 검토와 그때의 판정. 담당자가 답을 일관되게 맞출 때 참고한다.
 * 지난 검토가 인용한 문서에 그 뒤 새 판(또는 시행 예정 판)이 있으면 "개정 전 기준"으로 표시한다.
 */
export function SimilarReviews({ current }: { current: HistoryEntry }) {
  const history = useHistory(HISTORY_SCAN)
  const records = useReviewRecords()
  const updates = useRegulationFeed().data?.updates

  const similar = useMemo(() => findSimilarReviews(current, latestPerSession(history.data ?? [])), [current, history.data])
  // 개정 전 기준인지 보려면 지난 검토가 인용한 근거가 필요하다 (보여줄 몇 건만 상세를 부른다)
  const details = useHistoryDetails(similar.map((item) => item.entry.id))

  if (similar.length === 0) return null

  return (
    <section aria-labelledby="similar-title" className="flex flex-col gap-3 rounded-2xl border bg-card p-5">
      <div className="flex flex-col gap-1">
        <h2 id="similar-title" className="flex items-center gap-2 font-semibold">
          <History className="size-4 text-primary" aria-hidden />
          비슷한 지난 검토 {similar.length}건
        </h2>
        <p className="text-sm text-muted-foreground">같은 업체·쟁점을 다룬 지난 판정이에요. 이전 판단과 답변을 맞출 때 참고해 보세요.</p>
      </div>
      <ul className="flex flex-col divide-y">
        {similar.map((item, index) => {
          const detail = details[index]?.data
          const outdated = detail && updates ? newerVersionsSince(new Set(evidenceIdsOf(detail).map(documentBaseOf)), item.entry.createdAt.toISOString().slice(0, 10), updates) : []
          return <SimilarRow key={item.entry.sessionId} item={item} record={records[item.entry.sessionId] ?? null} outdated={outdated} />
        })}
      </ul>
    </section>
  )
}

/** 지난 검토의 메모 가운데 판단에 도움이 될 한 줄. 승인 근거 → 확인 필요 → 참고 순 */
function keyMemo(record: ReviewRecord | null): string | null {
  const memos = record?.memos ?? []
  const memo = memos.find((m) => m.tag === '승인 근거') ?? memos.find((m) => m.tag === '확인 필요') ?? memos[0]
  return memo ? memo.text : null
}

function SimilarRow({ item, record, outdated }: { item: SimilarReview; record: ReviewRecord | null; outdated: RegulationUpdate[] }) {
  const { entry, reasons } = item
  const aiVerdict = entry.outcome.kind === 'verdict' ? entry.outcome.verdict : null
  const finalVerdict = isVerdict(record?.process?.finalVerdict) ? record.process.finalVerdict : null
  const shown = finalVerdict ?? aiVerdict
  const memo = keyMemo(record)

  return (
    <li className="flex flex-col gap-1.5 py-3 first:pt-0 last:pb-0">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Link
          to="/history/$sessionId"
          params={{ sessionId: entry.sessionId }}
          className="min-w-0 flex-1 truncate text-sm font-medium hover:underline focus-visible:underline focus-visible:outline-none"
        >
          {entry.question}
        </Link>
        <span className="flex shrink-0 items-center gap-1.5 text-xs text-muted-foreground">
          {finalVerdict ? '담당자 판정' : 'AI 판정'}
          {shown && <VerdictBadge verdict={shown} />}
        </span>
      </div>
      <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-muted-foreground">
        <span className="tabular-nums">{formatDate(entry.createdAt)}</span>
        {entry.counterparty && <span>· {entry.counterparty}</span>}
        {reasons.map((reason) => (
          <span key={reason} className="rounded-full bg-accent px-2 py-0.5 text-accent-foreground">
            {reason}
          </span>
        ))}
      </div>
      {memo && <p className="text-xs text-muted-foreground">메모: {memo}</p>}
      {outdated.length > 0 && (
        <p className="flex items-start gap-1.5 rounded-md bg-amber-50 px-2.5 py-1.5 text-xs text-amber-950">
          <TriangleAlert className="mt-0.5 size-3.5 shrink-0" aria-hidden />
          <span>
            <strong className="font-semibold">개정 전 기준</strong> ·{' '}
            {outdated.map((update) => `「${update.title}」 ${update.pending ? `시행 예정 판(${update.publishedDate})` : `${update.publishedDate} 판`}`).join(', ')} 이전에 한 검토라 지금 기준과 다를 수 있어요
          </span>
        </p>
      )}
    </li>
  )
}
