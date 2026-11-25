import type { ReactNode } from 'react'
import { Link } from '@tanstack/react-router'
import { useReadUpdates, useRegulationFeed } from '@/entities/knowledge-base'
import { useMarketingConsents, usePartners, useVendors } from '@/entities/internal-status'
import { latestPerSession, useHistory, useIssueStats, VerdictBadge, type IssueStatRow, type IssueStats } from '@/entities/review'
import { countOpen, DONE_STATUS, useReviewRecords } from '@/entities/review-request'
import { useCurrentUser } from '@/entities/user'
import { formatDateTime } from '@/shared/lib/date'
import { Badge } from '@/shared/ui/badge'
import { Button } from '@/shared/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/shared/ui/card'
import { LoadError } from '@/shared/ui/load-error'
import { PageHeader } from '@/shared/ui/page-header'
import { SectionHeading } from '@/shared/ui/section-heading'
import { Skeleton } from '@/shared/ui/skeleton'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/shared/ui/table'
import { ProcessingSection } from './ProcessingSection'

const percent = (part: number, whole: number) => (whole > 0 ? Math.round((part / whole) * 100) : 0)

/** 담당자용 현황판: 핵심 지표, 처리 현황, 판정 통계, 최근 검토, 사내 현황, 규정 업데이트 */
export function DashboardPage() {
  const { isManager } = useCurrentUser()
  const stats = useIssueStats()

  if (!isManager) {
    return (
      <div className="rounded-xl border border-dashed p-14 text-center">
        <p className="font-medium">담당자만 볼 수 있는 화면입니다</p>
        <p className="mt-1 text-sm text-muted-foreground">사이드바에서 역할을 담당자로 바꾸면 볼 수 있습니다.</p>
      </div>
    )
  }

  return (
    <div className="flex flex-col gap-8">
      <PageHeader
        title="대시보드"
        description={stats.dataUpdatedAt > 0 ? `${formatDateTime(new Date(stats.dataUpdatedAt))} 기준` : '판정 통계를 불러오는 중입니다'}
        action={
          <Button variant="outline" onClick={() => stats.refetch()}>
            새로고침
          </Button>
        }
      />

      <Kpis stats={stats.data} loading={stats.isPending} />

      <ProcessingSection />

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
        {stats.isError && <LoadError what="점검 결과" hint="판정 서버가 켜져 있는지 확인해 주세요." onRetry={() => stats.refetch()} />}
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
        {stats.isError && <LoadError what="쟁점별 판정" hint="판정 서버가 켜져 있는지 확인해 주세요." onRetry={() => stats.refetch()} />}
        {stats.data && <IssueTable rows={stats.data.byIssue} />}
      </section>

      <div className="grid gap-4 lg:grid-cols-3">
        <RecentReviews />
        <InternalSummary />
        <UpdatesSummary />
      </div>
    </div>
  )
}

function Kpis({ stats, loading }: { stats: IssueStats | undefined; loading: boolean }) {
  const history = useHistory()
  const recordMap = useReviewRecords()
  const records = Object.values(recordMap)
  const openCount = countOpen(latestPerSession(history.data ?? []).map((entry) => entry.sessionId), recordMap)
  const done = records.filter((record) => record.process?.status === DONE_STATUS).length
  const memos = records.reduce((sum, record) => sum + record.memos.length, 0)
  const judged = stats ? stats.total - stats.needInfo : 0
  const risky = stats ? stats.overall.filter(({ verdict }) => verdict === '조건부 가능' || verdict === '불가').reduce((sum, c) => sum + c.count, 0) : 0

  return (
    <section aria-label="핵심 지표" className="grid grid-cols-2 gap-3 lg:grid-cols-4">
      <Kpi label="확인할 검토" value={openCount} unit="건" note={`답변 완료 ${done}건 · 메모 ${memos}개`} to />
      <Kpi label="점검 건수" value={stats?.total} unit="건" note="사내 판정까지 간 점검 전체" loading={loading} />
      <Kpi label="추가 조치가 필요한 비율" value={stats && percent(risky, judged)} unit="%" note="조건부 가능·불가 판정" loading={loading} />
      <Kpi label="되물음 비율" value={stats && percent(stats.needInfo, stats.total)} unit="%" note={stats ? `사내 정보 부족 ${stats.needInfo}건` : ''} loading={loading} />
    </section>
  )
}

function Kpi({ label, value, unit, note, loading, to }: { label: string; value: number | undefined; unit: string; note: string; loading?: boolean; to?: boolean }) {
  const body = (
    <Card size="sm" className="h-full">
      <CardHeader>
        <CardTitle className="text-muted-foreground">{label}</CardTitle>
      </CardHeader>
      <CardContent className="flex flex-col gap-1">
        {loading ? (
          <Skeleton className="h-8 w-16" />
        ) : (
          <span>
            <span className="text-3xl font-semibold tabular-nums">{value ?? '-'}</span>
            {value !== undefined && <span className="ml-0.5 text-sm">{unit}</span>}
          </span>
        )}
        <span className="text-xs text-muted-foreground">{note}</span>
      </CardContent>
    </Card>
  )
  return to ? (
    <Link to="/history" className="rounded-xl focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none [&>div]:transition-shadow hover:[&>div]:ring-primary/40">
      {body}
    </Link>
  ) : (
    body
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

function Panel({ title, action, children }: { title: string; action?: ReactNode; children: ReactNode }) {
  return (
    <Card>
      <CardHeader className="flex items-center justify-between">
        <CardTitle>{title}</CardTitle>
        {action}
      </CardHeader>
      <CardContent>{children}</CardContent>
    </Card>
  )
}

function MoreLink({ to, children }: { to: '/history' | '/internal' | '/updates'; children: ReactNode }) {
  return (
    <Link to={to} className="text-xs text-primary underline-offset-4 hover:underline">
      {children}
    </Link>
  )
}

function RecentReviews() {
  const history = useHistory()
  const recent = latestPerSession(history.data ?? []).slice(0, 5)
  return (
    <Panel title="최근 검토" action={<MoreLink to="/history">검토함 보기</MoreLink>}>
      {history.isPending ? (
        <Skeleton className="h-32 w-full" />
      ) : recent.length === 0 ? (
        <p className="text-sm text-muted-foreground">아직 검토가 없습니다.</p>
      ) : (
        <ol className="flex flex-col gap-2">
          {recent.map((entry) => (
            <li key={entry.sessionId} className="flex items-center justify-between gap-2 text-sm">
              <Link to="/history/$sessionId" params={{ sessionId: entry.sessionId }} className="truncate hover:underline">
                {entry.question}
              </Link>
              {entry.outcome.kind === 'verdict' ? <VerdictBadge verdict={entry.outcome.verdict} /> : <Badge variant="outline">되물음</Badge>}
            </li>
          ))}
        </ol>
      )}
    </Panel>
  )
}

function InternalSummary() {
  const vendors = useVendors()
  const partners = usePartners()
  const consents = useMarketingConsents()
  const count = (n: number | undefined, unit: string) => (n === undefined ? '-' : `${n}${unit}`)
  const notConsented = consents.data?.filter((channel) => !channel.consented).length
  return (
    <Panel title="사내 현황" action={<MoreLink to="/internal">자세히</MoreLink>}>
      <dl className="grid grid-cols-[1fr_auto] gap-y-2 text-sm">
        <dt className="text-muted-foreground">등록 수탁사</dt>
        <dd className="text-right tabular-nums">{count(vendors.data?.length, '곳')}</dd>
        <dt className="text-muted-foreground">재수탁 업체가 있는 수탁사</dt>
        <dd className="text-right tabular-nums">{count(vendors.data?.filter((v) => v.subcontractors.length > 0).length, '곳')}</dd>
        <dt className="text-muted-foreground">입점 판매자</dt>
        <dd className="text-right tabular-nums">{count(partners.data?.length, '곳')}</dd>
        <dt className="text-muted-foreground">마케팅 동의 없는 수집 경로</dt>
        <dd className="text-right tabular-nums">{count(notConsented, '개')}</dd>
      </dl>
      {vendors.isError && <p className="mt-2 text-xs text-destructive">판정 서버(3번)에 연결하지 못했습니다.</p>}
    </Panel>
  )
}

function UpdatesSummary() {
  const feed = useRegulationFeed()
  const read = useReadUpdates()
  const updates = feed.data?.updates ?? []
  const unread = updates.filter((update) => !read[update.id]).length
  return (
    <Panel title="규정 업데이트" action={<MoreLink to="/updates">전체 보기</MoreLink>}>
      {feed.isError ? (
        <p className="text-sm text-muted-foreground">지식베이스 문서 목록을 불러오지 못했습니다.</p>
      ) : updates.length === 0 ? (
        <p className="text-sm text-muted-foreground">새 문서가 없습니다.</p>
      ) : (
        <div className="flex flex-col gap-2">
          {unread > 0 && <Badge className="bg-secondary text-secondary-foreground">안 읽음 {unread}건</Badge>}
          <ul className="flex flex-col gap-2">
            {updates.slice(0, 3).map((update) => (
              <li key={update.id} className="flex items-center justify-between gap-2 text-sm">
                <span className="truncate">{update.title}</span>
                <span className="shrink-0 text-xs text-muted-foreground tabular-nums">{update.publishedDate}</span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </Panel>
  )
}
