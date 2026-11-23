import { ArrowRight } from 'lucide-react'
import { isVerdict, VERDICT_MEANING, VerdictBadge, type ReviewDetail } from '@/entities/review'
import { ProcessStatusBadge, processStatusOf, requesterOf, type ReviewRecord } from '@/entities/review-request'
import { formatDateTime } from '@/shared/lib/date'
import { Badge } from '@/shared/ui/badge'

/** 상세 맨 위 요약: 질문, AI 판정 → 최종 판정, 처리 상태, 업체, 요청자 */
export function ReviewSummary({ detail, record }: { detail: ReviewDetail | null; record: ReviewRecord | null }) {
  const entry = detail?.entry
  const process = record?.process ?? null
  const question = entry?.question ?? record?.question ?? ''
  const createdAt = entry?.createdAt ?? (record ? new Date(record.createdAt) : null)
  const aiVerdict = entry?.outcome.kind === 'verdict' ? entry.outcome.verdict : isVerdict(record?.verdict) ? record.verdict : null
  const finalVerdict = isVerdict(process?.finalVerdict) ? process.finalVerdict : null
  const requester = requesterOf(record)

  return (
    <section aria-labelledby="review-question" className="grid gap-5 rounded-2xl border bg-card p-5 md:grid-cols-[minmax(0,1fr)_16rem]">
      <div className="flex flex-col gap-3">
        <span className="text-xs text-muted-foreground">
          {requester ? `${requester} 문의` : '검토'}
          {createdAt && ` · ${formatDateTime(createdAt)}`}
        </span>
        <h1 id="review-question" className="text-xl leading-snug font-semibold">
          {question}
        </h1>
        <div className="flex flex-wrap items-center gap-2 text-sm">
          <span className="text-muted-foreground">AI 1차 판정</span>
          {aiVerdict ? <VerdictBadge verdict={aiVerdict} /> : <Badge variant="outline">{entry?.outcome.kind === 'need-info' ? '정보 필요' : '판정 없음'}</Badge>}
          {finalVerdict && (
            <>
              <ArrowRight className="size-4 text-muted-foreground" aria-hidden />
              <span className="text-muted-foreground">최종 판정</span>
              <VerdictBadge verdict={finalVerdict} />
            </>
          )}
          <ProcessStatusBadge status={processStatusOf(record)} />
          {entry && !entry.internalEnabled && <Badge variant="outline">사내 현황 미반영</Badge>}
        </div>
        {(finalVerdict ?? aiVerdict) && <p>{VERDICT_MEANING[(finalVerdict ?? aiVerdict)!]}</p>}
      </div>
      <dl className="grid grid-cols-[auto_1fr] content-start gap-x-4 gap-y-2 border-t pt-4 text-sm md:border-t-0 md:border-l md:pt-0 md:pl-5">
        <dt className="text-muted-foreground">상대 업체</dt>
        <dd>{entry?.counterparty ?? '-'}</dd>
        {entry?.subVendor && (
          <>
            <dt className="text-muted-foreground">하위 업체</dt>
            <dd>{entry.subVendor}</dd>
          </>
        )}
        <dt className="text-muted-foreground">쟁점</dt>
        <dd>{detail && detail.issues.length > 0 ? detail.issues.map((issue) => issue.issue).join(', ') : '-'}</dd>
        <dt className="text-muted-foreground">요청자</dt>
        <dd>{requester ?? '-'}</dd>
        {process && (
          <>
            <dt className="text-muted-foreground">마지막 저장</dt>
            <dd>
              {formatDateTime(new Date(process.savedAt))}
              {process.savedBy && ` · ${process.savedBy}`}
            </dd>
          </>
        )}
      </dl>
    </section>
  )
}
