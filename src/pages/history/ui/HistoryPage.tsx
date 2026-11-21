import { useState, type ReactNode } from 'react'
import { useHistory, useIssueStats, VerdictBadge, type HistoryEntry, type IssueStatRow, type IssueStats } from '@/entities/review'
import { formatDateTime } from '@/shared/lib/date'
import { Badge } from '@/shared/ui/badge'
import { Button } from '@/shared/ui/button'
import { InfoTip } from '@/shared/ui/info-tip'
import { Card, CardContent, CardHeader, CardTitle } from '@/shared/ui/card'
import { Skeleton } from '@/shared/ui/skeleton'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/shared/ui/table'
import { HistoryDetailModal } from './HistoryDetailModal'

export function HistoryPage() {
  const stats = useIssueStats()
  const history = useHistory()
  // 상세를 보고 있는 기록. 없으면 null
  const [openId, setOpenId] = useState<number | null>(null)

  return (
    <div className="flex flex-col gap-8">
      <header className="flex flex-col gap-1">
        <h1 className="text-2xl font-semibold">이력</h1>
        <p className="text-muted-foreground">지금까지 한 점검의 결과를 모아 봅니다.</p>
      </header>

      <section aria-labelledby="result-title" className="flex flex-col gap-3">
        <SectionHeading
          id="result-title"
          title="점검 결과"
          count={stats.data && `총 ${stats.data.total}건`}
          hint={
            <>
              <p>점검 한 건마다 나온 최종 결과입니다.</p>
              <p>되물음은 정보가 모자라 판정하지 못하고 다시 물어본 점검입니다.</p>
            </>
          }
        />
        {stats.isPending && <Skeleton className="h-24 w-full" />}
        {stats.isError && <LoadError what="점검 결과" onRetry={() => stats.refetch()} />}
        {stats.data && <ResultCards stats={stats.data} />}
      </section>

      <section aria-labelledby="issue-title" className="flex flex-col gap-3">
        <SectionHeading
          id="issue-title"
          title="쟁점별 판정"
          hint={
            <>
              <p>점검 한 건에 쟁점이 여러 개 들어갈 수 있습니다.</p>
              <p>그래서 여기 건수는 위의 점검 건수와 다릅니다.</p>
              <p>쟁점 가운데 가장 엄격한 판정이 그 점검의 최종 결과가 됩니다.</p>
            </>
          }
        />
        {stats.isPending && <Skeleton className="h-64 w-full" />}
        {stats.isError && <LoadError what="쟁점별 판정" onRetry={() => stats.refetch()} />}
        {stats.data && <IssueTable rows={stats.data.byIssue} />}
      </section>

      <section aria-labelledby="list-title" className="flex flex-col gap-3">
        <div className="flex items-baseline gap-2">
          <h2 id="list-title" className="text-lg font-medium">
            점검 기록
          </h2>
          <span className="text-sm text-muted-foreground">줄을 누르면 상세 내용을 볼 수 있습니다.</span>
        </div>
        {history.isPending && <Skeleton className="h-64 w-full" />}
        {history.isError && <LoadError what="점검 기록" onRetry={() => history.refetch()} />}
        {history.data && <HistoryTable entries={history.data} onOpen={setOpenId} />}
      </section>

      <HistoryDetailModal id={openId} onClose={() => setOpenId(null)} />
    </div>
  )
}

function LoadError({ what, onRetry }: { what: string; onRetry: () => void }) {
  return (
    <div role="alert" className="flex items-center justify-between gap-4 rounded-lg border border-destructive/30 bg-destructive/5 p-4">
      <p className="text-sm">{what}을(를) 불러오지 못했습니다. 판정 서버가 켜져 있는지 확인해 주세요.</p>
      <Button variant="outline" size="sm" onClick={onRetry}>
        다시 시도
      </Button>
    </div>
  )
}

function SectionHeading({ id, title, count, hint }: { id: string; title: string; count?: string; hint: ReactNode }) {
  return (
    <div className="flex items-center gap-1.5">
      <h2 id={id} className="text-lg font-medium">
        {title}
      </h2>
      <InfoTip label={`${title} 설명`}>{hint}</InfoTip>
      {count && <span className="ml-1 text-sm text-muted-foreground">{count}</span>}
    </div>
  )
}

function ResultCards({ stats }: { stats: IssueStats }) {
  if (stats.total === 0) {
    return <p className="text-sm text-muted-foreground">아직 점검 기록이 없습니다.</p>
  }
  return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
      {stats.overall.map(({ verdict, count }) => (
        <ResultCard key={verdict} label={<VerdictBadge verdict={verdict} />} count={count} />
      ))}
      <ResultCard label={<Badge variant="outline">되물음</Badge>} count={stats.needInfo} />
    </div>
  )
}

function ResultCard({ label, count }: { label: ReactNode; count: number }) {
  return (
    <Card size="sm">
      <CardHeader>
        <CardTitle>{label}</CardTitle>
      </CardHeader>
      <CardContent className={count === 0 ? 'text-muted-foreground' : undefined}>
        <span className="text-2xl font-semibold tabular-nums">{count}</span>
        <span className="ml-0.5 text-sm">건</span>
      </CardContent>
    </Card>
  )
}

function IssueTable({ rows }: { rows: IssueStatRow[] }) {
  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead className="w-40">쟁점</TableHead>
          <TableHead>판정</TableHead>
          <TableHead className="w-24 text-right">판정 횟수</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {rows.map((row) =>
          row.total === 0 ? (
            <TableRow key={row.issue} className="text-muted-foreground">
              <TableCell>{row.issue}</TableCell>
              <TableCell>기록 없음</TableCell>
              <TableCell className="text-right">-</TableCell>
            </TableRow>
          ) : (
            <TableRow key={row.issue}>
              <TableCell className="font-medium">{row.issue}</TableCell>
              <TableCell>
                <div className="flex flex-wrap gap-1.5">
                  {row.counts
                    .filter(({ count }) => count > 0)
                    .map(({ verdict, count }) => (
                      <VerdictBadge key={verdict} verdict={verdict} count={count} />
                    ))}
                </div>
              </TableCell>
              <TableCell className="text-right tabular-nums">{row.total}건</TableCell>
            </TableRow>
          ),
        )}
      </TableBody>
    </Table>
  )
}

/** 점검 한 건의 쟁점별 판정. 가능이 아닌 쟁점은 이유를 함께 적는다 (최종 결과가 왜 그렇게 나왔는지 보이도록) */
function IssueVerdictList({ entry }: { entry: HistoryEntry }) {
  if (entry.outcome.kind === 'need-info') {
    return <p className="text-xs text-muted-foreground">{entry.outcome.question ?? '정보가 모자라 판정하지 못했습니다.'}</p>
  }
  if (entry.issues.length === 0) {
    return <span className="text-muted-foreground">-</span>
  }
  return (
    <ul className="flex flex-col gap-1.5">
      {entry.issues.map(({ issue, verdict, reason }) => (
        <li key={issue}>
          <div className="flex items-center gap-1.5">
            <span>{issue}</span>
            {verdict && <VerdictBadge verdict={verdict} />}
          </div>
          {verdict && verdict !== '가능' && reason && <p className="mt-0.5 text-xs break-keep text-muted-foreground">{reason}</p>}
        </li>
      ))}
    </ul>
  )
}

function HistoryTable({ entries, onOpen }: { entries: HistoryEntry[]; onOpen: (id: number) => void }) {
  if (entries.length === 0) {
    return <p className="text-sm text-muted-foreground">아직 점검 기록이 없습니다.</p>
  }
  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead className="w-36">일시</TableHead>
          <TableHead>질문</TableHead>
          <TableHead className="w-32">상대 업체</TableHead>
          <TableHead className="w-80">쟁점별 판정</TableHead>
          <TableHead className="w-28">최종 결과</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {entries.map((entry) => (
          <TableRow key={entry.id} className="cursor-pointer" onClick={() => onOpen(entry.id)}>
            <TableCell className="text-muted-foreground tabular-nums">{formatDateTime(entry.createdAt)}</TableCell>
            <TableCell className="whitespace-normal">
              {/* 키보드로도 열 수 있게 질문을 버튼으로 둔다. 줄 전체 클릭과 겹치지 않게 전파를 막는다 */}
              <button
                type="button"
                className="cursor-pointer rounded-sm text-left hover:underline focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
                onClick={(event) => {
                  event.stopPropagation()
                  onOpen(entry.id)
                }}
              >
                {entry.question}
              </button>
              {!entry.internalEnabled && (
                <Badge variant="outline" className="ml-2">
                  사내 현황 미반영
                </Badge>
              )}
            </TableCell>
            <TableCell className="whitespace-normal">
              {entry.counterparty ?? <span className="text-muted-foreground">-</span>}
              {entry.subVendor && <div className="text-xs text-muted-foreground">하위 업체: {entry.subVendor}</div>}
            </TableCell>
            <TableCell className="whitespace-normal">
              <IssueVerdictList entry={entry} />
            </TableCell>
            <TableCell>
              {entry.outcome.kind === 'verdict' ? (
                <VerdictBadge verdict={entry.outcome.verdict} />
              ) : (
                <Badge variant="outline">되물음</Badge>
              )}
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  )
}
