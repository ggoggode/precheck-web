import { useMemo, type ReactNode } from 'react'
import { Link } from '@tanstack/react-router'
import { ArrowRight, Bell, PencilLine } from 'lucide-react'
import { latestPerSession, useHistory, VerdictBadge, type HistoryEntry } from '@/entities/review'
import { DONE_STATUS, isOpen, isOwnedBy, useReviewRecords, type ReviewRecord } from '@/entities/review-request'
import { discardPausedReview, pausedStatus, usePausedReviews } from '@/entities/session'
import { useCurrentUser } from '@/entities/user'
import { formatShortDateTime } from '@/shared/lib/date'
import { Button } from '@/shared/ui/button'

/** 첫 화면: 알림, 가운데 입력칸(children), 이어서 할 검토, 최근 자주 들어온 검토 */
export function PrecheckHome({ children }: { children: ReactNode }) {
  return (
    <div className="mx-auto flex max-w-3xl flex-col items-center gap-8 pt-[8vh]">
      <Notice />
      <h1 className="text-center text-3xl font-semibold tracking-tight">개인정보 처리 검토 Assistant</h1>
      {children}
      <PausedReviews />
      <PopularReviews />
    </div>
  )
}

/** 담당자에게는 확인할 검토를, 직원(직원 기능을 켰을 때)에게는 담당자가 확인 중인 요청을 알림 모양으로 보여준다 */
function Notice() {
  const { user, isManager } = useCurrentUser()
  const recordMap = useReviewRecords()
  const history = useHistory()

  if (isManager) {
    // 이력과 이 브라우저의 기록을 합쳐, 아직 끝내지 않은 검토 (최근 것부터)
    const latest = latestPerSession(history.data ?? [])
    const inHistory = new Set(latest.map((entry) => entry.sessionId))
    const historyOpen = latest.filter((entry) => isOpen(recordMap[entry.sessionId]))
    // 3번에 없는 기록(데모 등)
    const localOpen = Object.values(recordMap).filter((record) => isOpen(record) && !inHistory.has(record.sessionId))
    const questions = [...localOpen.map((record) => record.question), ...historyOpen.map((entry) => entry.question)]
    if (questions.length > 0) {
      return (
        <NoticeCard
          count={questions.length}
          title={`확인할 검토 ${questions.length}건`}
          detail={`${questions[0]}${questions.length > 1 ? ` 외 ${questions.length - 1}건` : ''}`}
          action="검토함 보기"
        />
      )
    }
    return null
  }

  const mine = Object.values(recordMap).filter((r) => isOwnedBy(r, user.id) && r.request)
  const waiting = mine.filter((r) => isOpen(r))
  const answered = latestAnswered(mine)
  if (waiting.length > 0) {
    return <NoticeCard count={waiting.length} title={`담당자가 확인 중인 요청 ${waiting.length}건`} detail={waiting[0].question} action="내 검토 보기" />
  }
  if (answered) {
    return <NoticeCard count={1} title="담당자 회신이 도착했어요" detail={answered.question} action="내 검토 보기" />
  }
  return null
}

function latestAnswered(records: ReviewRecord[]): ReviewRecord | null {
  const done = records.filter((r) => r.process?.status === DONE_STATUS).sort((a, b) => b.process!.savedAt.localeCompare(a.process!.savedAt))
  return done[0] ?? null
}

function NoticeCard({ count, title, detail, action }: { count: number; title: string; detail: string; action: string }) {
  return (
    <Link
      to="/history"
      className="flex w-full max-w-xl items-center gap-3 rounded-2xl border bg-card px-4 py-3 shadow-float transition-colors hover:border-primary/40 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
    >
      <span className="relative flex size-10 shrink-0 items-center justify-center rounded-full bg-accent text-primary">
        <Bell className="size-5" aria-hidden />
        <span className="absolute -top-0.5 -right-0.5 flex size-5 items-center justify-center rounded-full bg-primary text-xs font-semibold text-primary-foreground tabular-nums">{count}</span>
      </span>
      <span className="flex min-w-0 flex-col">
        <span className="font-semibold">{title}</span>
        <span className="truncate text-sm text-muted-foreground">{detail}</span>
      </span>
      <span className="ml-auto flex shrink-0 items-center gap-1 text-sm font-medium text-primary">
        {action}
        <ArrowRight className="size-4" aria-hidden />
      </span>
    </Link>
  )
}

/** 답을 적다가 멈춘 검토. 다른 사람에게 물어보고 돌아와 이어서 한다 */
function PausedReviews() {
  const paused = usePausedReviews()
  if (paused.length === 0) return null
  return (
    <section aria-labelledby="paused-title" className="flex w-full flex-col gap-3">
      <h2 id="paused-title" className="text-sm font-medium text-muted-foreground">
        이어서 할 검토 {paused.length}건
      </h2>
      <ul className="flex flex-col gap-2">
        {paused.slice(0, 5).map((review) => (
          <li key={review.sessionId} className="flex items-center gap-3 rounded-xl border bg-card px-4 py-3">
            <PencilLine className="size-4 shrink-0 text-primary" aria-hidden />
            <span className="flex min-w-0 flex-col">
              <span className="truncate text-sm">{review.question}</span>
              <span className="text-xs text-muted-foreground">
                {review.requester && `${review.requester} · `}
                {pausedStatus(review)} · {formatShortDateTime(new Date(review.savedAt))} 저장
              </span>
            </span>
            <span className="ml-auto flex shrink-0 gap-1">
              <Button variant="ghost" size="sm" onClick={() => discardPausedReview(review.sessionId)}>
                버리기
              </Button>
              <Button asChild size="sm">
                <Link to="/" search={{ resume: review.sessionId }}>
                  이어서
                </Link>
              </Button>
            </span>
          </li>
        ))}
      </ul>
    </section>
  )
}

interface PopularIssue {
  issue: string
  /** 그 쟁점의 가장 최근 질문 */
  latest: HistoryEntry
  count: number
}

/** 최근 이력에서 쟁점별로 가장 많이 들어온 검토 3개 */
function popularIssues(entries: HistoryEntry[]): PopularIssue[] {
  const byIssue = new Map<string, PopularIssue>()
  for (const entry of latestPerSession(entries)) {
    const issue = entry.issues[0]?.issue
    if (!issue) continue
    const prev = byIssue.get(issue)
    byIssue.set(issue, { issue, latest: prev?.latest ?? entry, count: (prev?.count ?? 0) + 1 })
  }
  return [...byIssue.values()].sort((a, b) => b.count - a.count).slice(0, 3)
}

function PopularReviews() {
  const history = useHistory()
  const popular = useMemo(() => popularIssues(history.data ?? []), [history.data])
  if (popular.length === 0) return null
  return (
    <section aria-labelledby="popular-title" className="flex w-full flex-col gap-3">
      <h2 id="popular-title" className="text-sm font-medium text-muted-foreground">
        최근 자주 들어온 검토
      </h2>
      <ul className="grid gap-3 sm:grid-cols-3">
        {popular.map(({ issue, latest, count }) => (
          <li key={issue}>
            <Link
              to="/history/$sessionId"
              params={{ sessionId: latest.sessionId }}
              className="flex h-full flex-col gap-2 rounded-xl border bg-card p-3 transition-colors hover:border-primary/40 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
            >
              <span className="text-xs font-medium text-primary">{issue}</span>
              <span className="line-clamp-2 text-sm">{latest.question}</span>
              <span className="mt-auto flex items-center gap-2 text-xs text-muted-foreground">
                {latest.outcome.kind === 'verdict' && <VerdictBadge verdict={latest.outcome.verdict} />}
                {count}건
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  )
}
