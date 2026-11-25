import { useMemo, useState } from 'react'
import { Link } from '@tanstack/react-router'
import { TriangleAlert } from 'lucide-react'
import { documentBaseOf, markUpdatesRead, newerVersionsSince, UPDATE_KINDS, useReadUpdates, useRegulationFeed, type RegulationUpdate, type UpcomingDocument, type UpdateKind } from '@/entities/knowledge-base'
import { evidenceIdsOf, latestPerSession, useHistory, useHistoryDetails, VerdictBadge, type HistoryEntry } from '@/entities/review'
import { isOwnedBy, useReviewRecords } from '@/entities/review-request'
import { useCurrentUser } from '@/entities/user'
import { cn } from 'cn'
import { daysUntil } from '@/shared/lib/date'
import { Button } from '@/shared/ui/button'
import { LoadError } from '@/shared/ui/load-error'
import { PageHeader } from '@/shared/ui/page-header'
import { Skeleton } from '@/shared/ui/skeleton'
import { Tabs, TabsList, TabsTrigger } from '@/shared/ui/tabs'

type KindFilter = '전체' | UpdateKind
const KIND_FILTERS: KindFilter[] = ['전체', ...UPDATE_KINDS]

const KIND_CLASS: Record<UpdateKind, string> = {
  '법령 개정': 'bg-primary text-primary-foreground',
  '안내서·지침': 'bg-secondary text-secondary-foreground',
  '처분·결정례': 'bg-muted text-foreground ring-1 ring-border',
}

// 영향 받는 검토를 찾으려고 상세를 불러 볼 최근 검토 수. 너무 많으면 3번에 요청이 몰린다
const IMPACT_SCAN_SIZE = 30

/** 세션 id → 인용한 근거의 문서 묶음. 최근 검토의 상세를 불러 근거 id에서 문서 부분만 뗀다 */
function useCitedDocuments(entries: HistoryEntry[]): Map<string, Set<string>> {
  const scanned = entries.filter((entry) => entry.outcome.kind === 'verdict' && entry.id > 0).slice(0, IMPACT_SCAN_SIZE)
  const details = useHistoryDetails(scanned.map((entry) => entry.id))
  const cited = new Map<string, Set<string>>()
  for (const result of details) {
    if (result.data) cited.set(result.data.entry.sessionId, new Set(evidenceIdsOf(result.data).map(documentBaseOf)))
  }
  return cited
}

export function RegulationUpdatesPage() {
  const { user, isManager } = useCurrentUser()
  const feed = useRegulationFeed()
  const read = useReadUpdates()
  const history = useHistory()
  const records = useReviewRecords()
  const [kind, setKind] = useState<KindFilter>('전체')
  const [unreadOnly, setUnreadOnly] = useState(false)

  const entries = useMemo(() => {
    const latest = latestPerSession(history.data ?? [])
    return isManager ? latest : latest.filter((entry) => isOwnedBy(records[entry.sessionId], user.id))
  }, [history.data, records, isManager, user.id])
  const cited = useCitedDocuments(entries)

  const updates = feed.data?.updates ?? []
  const unread = updates.filter((update) => !read[update.id])
  const visible = updates.filter((update) => (kind === '전체' || update.kind === kind) && (!unreadOnly || !read[update.id]))

  // 이 문서의 앞 판을 근거로 쓴 검토. 시행 예정이면 모두, 아니면 문서가 나오기 전에 한 검토만
  const impacted = (update: RegulationUpdate) =>
    entries.filter((entry) => newerVersionsSince(cited.get(entry.sessionId) ?? new Set(), entry.createdAt.toISOString().slice(0, 10), [update]).length > 0)

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="규정 업데이트"
        description="지식베이스에 새로 들어온 법령·안내서·사례와, 그 때문에 다시 볼 검토를 모아 봅니다."
        action={
          unread.length > 0 && (
            <Button variant="outline" onClick={() => markUpdatesRead(unread.map((update) => update.id))}>
              모두 읽음으로 표시
            </Button>
          )
        }
      />

      <div className="flex flex-wrap items-center justify-between gap-3">
        <Tabs value={kind} onValueChange={(value) => setKind(KIND_FILTERS.find((k) => k === value) ?? '전체')}>
          <TabsList>
            {KIND_FILTERS.map((value) => (
              <TabsTrigger key={value} value={value}>
                {value}
                <span className="text-xs text-muted-foreground tabular-nums">{value === '전체' ? updates.length : updates.filter((u) => u.kind === value).length}</span>
              </TabsTrigger>
            ))}
          </TabsList>
        </Tabs>
        <label className="flex cursor-pointer items-center gap-2 text-sm">
          <input type="checkbox" checked={unreadOnly} onChange={(event) => setUnreadOnly(event.target.checked)} className="size-4 accent-primary" />
          안 읽은 것만 ({unread.length})
        </label>
      </div>

      <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_17rem]">
        <section aria-label="업데이트 목록" className="flex flex-col gap-3">
          {feed.isPending && [0, 1, 2].map((i) => <Skeleton key={i} className="h-36 w-full" />)}
          {feed.isError && <LoadError what="지식베이스 문서 목록" hint="세션 서버(2번)와 지식베이스(1번)가 켜져 있는지 확인해 주세요." onRetry={() => feed.refetch()} />}
          {feed.data && visible.length === 0 && (
            <p className="rounded-xl border border-dashed p-10 text-center text-sm text-muted-foreground">{unreadOnly ? '새로 확인할 업데이트가 없습니다.' : '아직 업데이트가 없습니다.'}</p>
          )}
          {visible.map((update) => (
            <UpdateCard key={update.id} update={update} unread={!read[update.id]} impacted={impacted(update)} />
          ))}
        </section>
        <UpcomingList upcoming={feed.data?.upcoming ?? []} />
      </div>
    </div>
  )
}

function UpdateCard({ update, unread, impacted }: { update: RegulationUpdate; unread: boolean; impacted: HistoryEntry[] }) {
  return (
    <article className={cn('flex flex-col gap-2.5 rounded-xl border bg-card p-4', unread && 'border-primary/40')}>
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-xs text-muted-foreground">
          {unread && <span aria-label="안 읽음" className="size-2 rounded-full bg-primary" />}
          <span className={cn('rounded-full px-2 py-0.5 text-xs font-medium', KIND_CLASS[update.kind])}>{update.kind}</span>
          <span className="tabular-nums">{update.publishedDate}</span>
        </div>
        {unread && (
          <Button variant="ghost" size="xs" onClick={() => markUpdatesRead([update.id])}>
            읽음으로 표시
          </Button>
        )}
      </div>
      <h2 className="font-semibold">{update.title}</h2>
      <p className="text-sm">{update.summary}</p>
      <p className="text-xs text-muted-foreground">{update.meta}</p>
      {impacted.length > 0 ? (
        <div className="flex flex-col gap-2 rounded-lg bg-accent/60 p-3">
          <p className="text-sm font-medium text-accent-foreground">다시 확인할 검토 {impacted.length}건</p>
          <ul className="flex flex-col gap-1">
            {impacted.slice(0, 5).map((entry) => (
              <li key={entry.sessionId}>
                <Link to="/history/$sessionId" params={{ sessionId: entry.sessionId }} className="flex items-center justify-between gap-2 rounded-md px-2 py-1 text-sm hover:bg-card">
                  <span className="truncate">{entry.question}</span>
                  {entry.outcome.kind === 'verdict' && <VerdictBadge verdict={entry.outcome.verdict} />}
                </Link>
              </li>
            ))}
          </ul>
        </div>
      ) : (
        <p className="text-xs text-muted-foreground">이 문서를 근거로 쓴 이전 검토는 없습니다. 다음 검토부터 반영됩니다.</p>
      )}
    </article>
  )
}

function dDay(date: string): string {
  const days = daysUntil(date)
  if (days > 0) return `D-${days}`
  return days === 0 ? 'D-DAY' : '시행됨'
}

function UpcomingList({ upcoming }: { upcoming: UpcomingDocument[] }) {
  return (
    <aside aria-labelledby="upcoming-title" className="flex flex-col gap-3 rounded-xl border bg-muted/60 p-4 lg:sticky lg:top-8">
      <h2 id="upcoming-title" className="font-semibold">
        시행 예정
      </h2>
      {upcoming.length === 0 ? (
        <p className="text-sm text-muted-foreground">시행 예정인 문서가 없습니다.</p>
      ) : (
        <ol className="flex flex-col gap-3">
          {upcoming.slice(0, 6).map((doc) => {
            const [, month, day] = doc.date.split('-')
            return (
              <li key={doc.id} className="flex gap-3">
                <span className="flex w-11 shrink-0 flex-col items-center rounded-lg bg-card py-1 ring-1 ring-border">
                  <span className="text-[0.65rem] text-muted-foreground">{Number(month)}월</span>
                  <strong className="text-base leading-none tabular-nums">{day}</strong>
                </span>
                <span className="flex min-w-0 flex-col gap-0.5">
                  <span className="line-clamp-2 text-sm">{doc.title}</span>
                  <span className="text-xs font-medium text-primary">{dDay(doc.date)}</span>
                </span>
              </li>
            )
          })}
        </ol>
      )}
      <p className="flex gap-1.5 text-xs leading-relaxed text-muted-foreground">
        <TriangleAlert className="mt-0.5 size-3.5 shrink-0" aria-hidden />
        시행일이 지나면 지식베이스가 새 조문으로 바뀌고, 이전 조문을 인용한 검토의 근거에는 "현행이 아님" 안내가 붙습니다.
      </p>
    </aside>
  )
}
