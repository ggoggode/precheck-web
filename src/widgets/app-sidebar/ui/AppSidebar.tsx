import type { ReactNode } from 'react'
import { Link } from '@tanstack/react-router'
import { BarChart3, BookCheck, Building2, Inbox, Newspaper, Plus, Users } from 'lucide-react'
import { useUnreadUpdateCount } from '@/entities/knowledge-base'
import { latestPerSession, useHistory, type HistoryEntry, type Verdict } from '@/entities/review'
import { countOpen, isOwnedBy, useReviewRecords } from '@/entities/review-request'
import { ROLE_LABEL, useCurrentUser } from '@/entities/user'
import { LogoutButton } from '@/features/logout'
import { cn } from 'cn'

// 라우터가 현재 주소의 링크에 data-status="active"를 붙인다. 선택된 메뉴 모양은 그 속성으로 잡는다
const ITEM_CLASS = [
  'flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm text-muted-foreground transition-colors',
  'hover:bg-sidebar-accent hover:text-foreground',
  'data-[status=active]:bg-sidebar-accent data-[status=active]:font-medium data-[status=active]:text-sidebar-accent-foreground',
  'focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none',
].join(' ')

const RESULT_INK: Record<Verdict | '정보 필요', string> = {
  가능: 'text-emerald-800',
  '조건부 가능': 'text-amber-900',
  불가: 'text-red-800',
  '판단 불가': 'text-muted-foreground',
  '정보 필요': 'text-muted-foreground',
}

function CountBadge({ count, label }: { count: number; label: string }) {
  if (count === 0) return null
  return (
    <span aria-label={`${label} ${count}건`} className="ml-auto rounded-full bg-primary px-1.5 py-px text-xs font-medium text-primary-foreground tabular-nums">
      {count}
    </span>
  )
}

function NavItem({ to, icon, children }: { to: '/history' | '/updates' | '/dashboard' | '/internal' | '/admin/accounts' | '/admin/laws'; icon: ReactNode; children: ReactNode }) {
  return (
    <Link to={to} className={ITEM_CLASS}>
      {icon}
      {children}
    </Link>
  )
}

/** 왼쪽 사이드바. 화면을 내려도 따라온다 */
export function AppSidebar() {
  const { user, isManager, isAdmin } = useCurrentUser()
  const unreadUpdates = useUnreadUpdateCount()
  const records = useReviewRecords()
  // 검토함과 같은 범위(최근 200건)를 받아야 처리할 건수가 검토함의 숫자와 맞는다
  const history = useHistory(200)
  const latest = latestPerSession(history.data ?? [])
  const openCount = countOpen(latest.map((entry) => entry.sessionId), records)
  // 직원은 자기가 검토했거나 요청한 건만 본다
  const recent = latest
    .filter((entry) => isManager || isOwnedBy(records[entry.sessionId], user.id))
    .slice(0, 4)

  return (
    <aside aria-label="사이드바" className="sticky top-0 flex h-svh w-60 shrink-0 flex-col gap-5 border-r bg-sidebar px-3 py-5">
      <Link to="/" className="rounded px-2 text-lg font-bold tracking-tight text-primary focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none">
        꼬꼬마켓
      </Link>

      <Link
        to="/"
        activeOptions={{ exact: true }}
        className="flex items-center justify-center gap-1.5 rounded-lg bg-primary px-3 py-2 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/85 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:outline-none"
      >
        <Plus className="size-4" aria-hidden />새 검토요청
      </Link>

      <nav aria-label="주 메뉴" className="flex flex-col gap-0.5">
        <NavItem to="/history" icon={<Inbox className="size-4" aria-hidden />}>
          {isManager ? '검토함' : '내 검토'}
          {isManager && <CountBadge count={openCount} label="확인할 검토" />}
        </NavItem>
        <NavItem to="/updates" icon={<Newspaper className="size-4" aria-hidden />}>
          규정 업데이트
          <CountBadge count={unreadUpdates} label="안 읽은 업데이트" />
        </NavItem>
        {isManager && (
          <>
            <NavItem to="/dashboard" icon={<BarChart3 className="size-4" aria-hidden />}>
              대시보드
            </NavItem>
            {/* 관리자는 같은 화면을 아래 '관리 > 사내 현황 관리'에서 연다 (수정은 관리자만) */}
            {!isAdmin && (
              <NavItem to="/internal" icon={<Building2 className="size-4" aria-hidden />}>
                사내 현황
              </NavItem>
            )}
          </>
        )}
      </nav>

      {isAdmin && (
        <nav aria-label="관리 메뉴" className="flex flex-col gap-0.5">
          <span className="px-3 pb-1 text-xs font-medium text-muted-foreground">관리</span>
          <NavItem to="/admin/accounts" icon={<Users className="size-4" aria-hidden />}>
            계정 관리
          </NavItem>
          <NavItem to="/internal" icon={<Building2 className="size-4" aria-hidden />}>
            사내 현황 관리
          </NavItem>
          <NavItem to="/admin/laws" icon={<BookCheck className="size-4" aria-hidden />}>
            법령 관리
          </NavItem>
        </nav>
      )}

      {recent.length > 0 && (
        <div className="flex min-h-0 flex-col gap-1">
          <span className="px-3 text-xs font-medium text-muted-foreground">최근 검토</span>
          <ul className="flex flex-col gap-0.5 overflow-y-auto">
            {recent.map((entry) => (
              <li key={entry.sessionId}>
                <RecentLink entry={entry} />
              </li>
            ))}
          </ul>
        </div>
      )}

      <div className="mt-auto flex items-center gap-2.5 rounded-lg border bg-card p-2.5">
        <span aria-hidden className="flex size-8 shrink-0 items-center justify-center rounded-full bg-secondary text-sm font-semibold text-secondary-foreground">
          {user.name.slice(0, 1)}
        </span>
        <span className="flex min-w-0 flex-col gap-0.5">
          <span className="truncate text-sm font-medium">{user.name}</span>
          <span className="truncate text-xs text-muted-foreground">
            {user.dept} · {ROLE_LABEL[user.role]}
          </span>
        </span>
        <LogoutButton />
      </div>
    </aside>
  )
}

function RecentLink({ entry }: { entry: HistoryEntry }) {
  const label: Verdict | '정보 필요' = entry.outcome.kind === 'verdict' ? entry.outcome.verdict : '정보 필요'
  return (
    <Link to="/history/$sessionId" params={{ sessionId: entry.sessionId }} className={cn(ITEM_CLASS, 'flex-col items-start gap-0.5 py-1.5')}>
      <span className="line-clamp-1 text-foreground">{entry.question}</span>
      <span className={cn('text-xs', RESULT_INK[label])}>{label}</span>
    </Link>
  )
}
