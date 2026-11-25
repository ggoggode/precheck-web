import { useMemo, type ReactNode } from 'react'
import { Link } from '@tanstack/react-router'
import { latestPerSession, useHistory } from '@/entities/review'
import { ProcessStatusBadge, useReviewRecords } from '@/entities/review-request'
import { Card, CardContent, CardHeader, CardTitle } from '@/shared/ui/card'
import { LoadError } from '@/shared/ui/load-error'
import { SectionHeading } from '@/shared/ui/section-heading'
import { Skeleton } from '@/shared/ui/skeleton'
import { buildProcessingSummary, formatDuration, type DeptCount, type ProcessingSummary, type StatusCount } from '../model/processing'

// 처리 현황을 계산할 최근 검토 수 (검토함과 같은 범위)
const HISTORY_SCAN = 200

/** 담당자가 요청을 얼마나 처리했는지: 처리 상태별 건수, 답변까지 걸린 시간, 요청 부서, 오래 기다린 검토 */
export function ProcessingSection() {
  const history = useHistory(HISTORY_SCAN)
  const records = useReviewRecords()
  // 기다린 시간은 이력을 받은 시각 기준으로 잰다 (그리는 동안 시각이 바뀌지 않게)
  const summary = useMemo(
    () => (history.data ? buildProcessingSummary(latestPerSession(history.data), records, new Date(history.dataUpdatedAt)) : null),
    [history.data, history.dataUpdatedAt, records],
  )

  return (
    <section aria-labelledby="processing-title" className="flex flex-col gap-3">
      <SectionHeading
        id="processing-title"
        title="처리 현황"
        count={summary && `최근 검토 ${summary.total}건`}
        hint={
          <>
            <p>담당자가 저장한 처리 상태로 센 현황입니다. 처리 상태를 저장하지 않은 검토는 답변 대기로 셉니다.</p>
            <p>답변까지 걸린 시간은 검토를 시작한 때부터 답변 완료로 저장한 때까지입니다.</p>
            <p>요청 부서는 요청자 칸의 첫 단어입니다 (예: 마케팅팀 홍길동 → 마케팅팀).</p>
          </>
        }
      />
      {history.isPending && <Skeleton className="h-48 w-full" />}
      {history.isError && <LoadError what="처리 현황" hint="판정 서버가 켜져 있는지 확인해 주세요." onRetry={() => history.refetch()} />}
      {summary &&
        (summary.total === 0 ? (
          <p className="text-sm text-muted-foreground">아직 검토가 없습니다.</p>
        ) : (
          <>
            <div className="grid gap-3 lg:grid-cols-3">
              <StatusCard rows={summary.byStatus} total={summary.total} />
              <AnswerTimeCard summary={summary} />
              <DeptCard rows={summary.byDept} noRequester={summary.noRequester} />
            </div>
            <WaitingCard summary={summary} />
          </>
        ))}
    </section>
  )
}

/** 가로 막대 한 줄. 값은 항상 글자로도 보인다. 막대 길이가 줄마다 같은 기준이 되도록 글자 칸 너비를 고정한다 */
function BarRow({ label, value, max, note }: { label: ReactNode; value: number; max: number; note?: string }) {
  const width = max > 0 ? Math.max((value / max) * 100, value > 0 ? 4 : 0) : 0
  return (
    <li className="grid grid-cols-[7.5rem_1fr_2.5rem] items-center gap-3 text-sm">
      <span className="flex min-w-0 flex-col">
        <span className="truncate">{label}</span>
        {note && <span className="text-xs text-muted-foreground">{note}</span>}
      </span>
      <span className="h-2 rounded-full bg-muted" aria-hidden>
        <span className="block h-2 rounded-full bg-primary" style={{ width: `${width}%` }} />
      </span>
      <span className="text-right tabular-nums">{value}건</span>
    </li>
  )
}

function StatusCard({ rows, total }: { rows: StatusCount[]; total: number }) {
  return (
    <Card size="sm">
      <CardHeader>
        <CardTitle className="text-muted-foreground">처리 상태</CardTitle>
      </CardHeader>
      <CardContent>
        <ul className="flex flex-col gap-2.5">
          {rows.map((row) => (
            <BarRow key={row.status} label={<ProcessStatusBadge status={row.status} />} value={row.count} max={total} />
          ))}
        </ul>
      </CardContent>
    </Card>
  )
}

function AnswerTimeCard({ summary }: { summary: ProcessingSummary }) {
  const time = summary.answerTime
  return (
    <Card size="sm">
      <CardHeader>
        <CardTitle className="text-muted-foreground">답변까지 걸린 시간</CardTitle>
      </CardHeader>
      <CardContent className="flex flex-col gap-1">
        {time ? (
          <>
            <span>
              <span className="text-3xl font-semibold tabular-nums">{formatDuration(time.medianMs)}</span>
              <span className="ml-1 text-sm text-muted-foreground">중앙값</span>
            </span>
            <span className="text-sm">
              24시간 안에 답변 <strong className="font-semibold tabular-nums">{time.within24hPercent}%</strong>
            </span>
            <span className="text-xs text-muted-foreground">답변 완료 {time.count}건 기준</span>
          </>
        ) : (
          <p className="text-sm text-muted-foreground">아직 답변 완료로 저장한 검토가 없습니다.</p>
        )}
      </CardContent>
    </Card>
  )
}

function DeptCard({ rows, noRequester }: { rows: DeptCount[]; noRequester: number }) {
  const max = Math.max(0, ...rows.map((row) => row.total))
  return (
    <Card size="sm">
      <CardHeader>
        <CardTitle className="text-muted-foreground">요청 부서</CardTitle>
      </CardHeader>
      <CardContent className="flex flex-col gap-2.5">
        {rows.length === 0 ? (
          <p className="text-sm text-muted-foreground">요청자를 적은 검토가 없습니다. 새 검토요청에서 요청자를 적으면 부서별로 모입니다.</p>
        ) : (
          <ul className="flex flex-col gap-2.5">
            {rows.map((row) => (
              <BarRow key={row.dept} label={row.dept} value={row.total} max={max} note={row.open > 0 ? `처리 필요 ${row.open}` : undefined} />
            ))}
          </ul>
        )}
        {noRequester > 0 && <span className="text-xs text-muted-foreground">요청자 없음 {noRequester}건</span>}
      </CardContent>
    </Card>
  )
}

function WaitingCard({ summary }: { summary: ProcessingSummary }) {
  return (
    <Card size="sm">
      <CardHeader className="flex items-center justify-between">
        <CardTitle className="text-muted-foreground">오래 기다린 검토</CardTitle>
        <Link to="/history" className="text-xs text-primary underline-offset-4 hover:underline">
          검토함 보기
        </Link>
      </CardHeader>
      <CardContent>
        {summary.waiting.length === 0 ? (
          <p className="text-sm text-muted-foreground">답변을 기다리는 검토가 없습니다.</p>
        ) : (
          <ol className="flex flex-col divide-y">
            {summary.waiting.map(({ entry, status, requester, waitedMs }) => (
              <li key={entry.sessionId} className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 py-2 text-sm first:pt-0 last:pb-0">
                <Link to="/history/$sessionId" params={{ sessionId: entry.sessionId }} className="min-w-0 flex-1 truncate hover:underline">
                  {entry.question}
                </Link>
                <span className="flex shrink-0 items-center gap-2 text-xs text-muted-foreground">
                  {requester ?? '요청자 없음'}
                  <ProcessStatusBadge status={status} />
                  <span className="w-16 text-right font-medium text-foreground tabular-nums">{formatDuration(waitedMs)}째</span>
                </span>
              </li>
            ))}
          </ol>
        )}
      </CardContent>
    </Card>
  )
}
