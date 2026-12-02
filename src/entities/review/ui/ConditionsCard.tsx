import { cn } from 'cn'
import type { Verdict } from '../model/verdict'

export interface ConditionIssue {
  issue: string
  verdict: Verdict | null
  reason: string
}

interface ConditionsCardProps {
  verdict: Verdict
  /** 진행하려면 해야 할 일. 조건부 가능에서는 이것이 곧 "조건"이다 */
  actions: string[]
  issues: ConditionIssue[]
  /** 판정에 모자랐던 정보 */
  missing?: string[]
}

const TONE_CLASS: Record<Verdict, string> = {
  가능: 'border-emerald-200 bg-emerald-50/60',
  '조건부 가능': 'border-amber-300 bg-amber-50/70',
  불가: 'border-red-200 bg-red-50/60',
  '판단 불가': 'border-border bg-muted/60',
}

/**
 * 판정 바로 아래에 두는 "그래서 무엇을 해야 하나". 조건부 가능이면 진행 조건을 맨 앞에 보여준다.
 * 판정 이름만으로는 무엇이 필요한지 와닿지 않는다는 피드백에 따라, 해야 할 일을 탭 안이 아니라 여기서 바로 보인다.
 */
export function ConditionsCard({ verdict, actions, issues, missing = [] }: ConditionsCardProps) {
  const flagged = issues.filter((issue) => issue.reason && (issue.verdict === '조건부 가능' || issue.verdict === '불가'))
  const blocked = issues.filter((issue) => issue.verdict === '불가')

  return (
    <section aria-labelledby="conditions-title" className={cn('flex flex-col gap-4 rounded-2xl border p-5', TONE_CLASS[verdict])}>
      {verdict === '조건부 가능' && (
        <>
          <Heading title={actions.length > 0 ? `진행 조건 ${actions.length}가지` : '진행 조건'} note="모두 갖추면 진행할 수 있어요" />
          {actions.length > 0 ? <ActionList actions={actions} /> : <p className="text-sm">판정에 조건이 따로 적혀 있지 않아요. 아래 쟁점별 판정에서 이유를 확인해 주세요.</p>}
          {flagged.length > 0 && <ReasonList title="조건이 붙은 이유" issues={flagged} />}
        </>
      )}
      {verdict === '불가' && (
        <>
          <Heading title="진행이 어려운 이유" />
          <ReasonList issues={blocked.length > 0 ? blocked : flagged} />
          {actions.length > 0 && (
            <div className="flex flex-col gap-2">
              <h3 className="text-sm font-medium">진행하려면 바꿔야 할 것</h3>
              <ActionList actions={actions} />
            </div>
          )}
        </>
      )}
      {verdict === '가능' &&
        (actions.length > 0 ? (
          <>
            <Heading title={`진행하면서 챙길 일 ${actions.length}가지`} />
            <ActionList actions={actions} />
          </>
        ) : (
          <Heading title="추가로 할 일은 없어요" />
        ))}
      {verdict === '판단 불가' && (
        <>
          <Heading title="판단하려면 확인할 것" />
          {missing.length > 0 && <p className="text-sm">더 필요한 정보: {missing.join(', ')}</p>}
          {actions.length > 0 ? <ActionList actions={actions} /> : missing.length === 0 && <p className="text-sm">아래 쟁점별 판정에서 이유를 확인해 주세요.</p>}
        </>
      )}
    </section>
  )
}

function Heading({ title, note }: { title: string; note?: string }) {
  return (
    <div className="flex flex-wrap items-baseline gap-x-2 gap-y-1">
      <h2 id="conditions-title" className="text-lg font-semibold">
        {title}
      </h2>
      {note && <span className="text-sm text-muted-foreground">{note}</span>}
    </div>
  )
}

function ActionList({ actions }: { actions: string[] }) {
  return (
    <ol className="flex flex-col gap-2">
      {actions.map((action, index) => (
        <li key={action} className="flex items-start gap-3 rounded-lg bg-card p-3 shadow-xs ring-1 ring-border">
          <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-primary text-xs font-semibold text-primary-foreground tabular-nums">{index + 1}</span>
          <span className="pt-0.5 leading-relaxed">{action}</span>
        </li>
      ))}
    </ol>
  )
}

function ReasonList({ title, issues }: { title?: string; issues: ConditionIssue[] }) {
  if (issues.length === 0) return null
  return (
    <div className="flex flex-col gap-1.5">
      {title && <h3 className="text-sm font-medium text-muted-foreground">{title}</h3>}
      <ul className="flex flex-col gap-1.5 text-sm">
        {issues.map((issue) => (
          <li key={issue.issue}>
            <span className="font-medium">{issue.issue}</span>
            <span className="text-muted-foreground"> · </span>
            {issue.reason}
          </li>
        ))}
      </ul>
    </div>
  )
}
