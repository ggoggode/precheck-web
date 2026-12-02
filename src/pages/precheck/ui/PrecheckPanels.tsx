import { useEffect, useState } from 'react'
import { Link } from '@tanstack/react-router'
import { ArrowRight, Check } from 'lucide-react'
import { ConditionsCard, isVerdict, toReplyMessage, VERDICT_MEANING, VerdictBadge } from '@/entities/review'
import { toAskMessage, type SessionStep } from '@/entities/session'
import { useCurrentUser } from '@/entities/user'
import { cn } from 'cn'
import { Badge } from '@/shared/ui/badge'
import { Button } from '@/shared/ui/button'
import { CopyButton } from '@/shared/ui/copy-button'
import { Spinner } from '@/shared/ui/spinner'
import { Textarea } from '@/shared/ui/textarea'

const STEPS = ['요청 입력', '추가 정보', '근거·검증', '사내 판정'] as const

/** 위쪽 진행 단계 */
export function StepBar({ stage }: { stage: 'reading' | 'ask' | 'judging' | 'done' | 'error' }) {
  const current = { reading: 0, ask: 1, judging: 2, done: 4, error: 0 }[stage]
  return (
    <ol aria-label="진행 단계" className="flex gap-2">
      {STEPS.map((label, index) => (
        <li
          key={label}
          aria-current={index === current ? 'step' : undefined}
          className={cn('flex w-20 flex-col gap-1.5 text-xs', index <= current ? 'font-medium text-foreground' : 'text-muted-foreground')}
        >
          <span className={cn('h-1 rounded-full', index < current ? 'bg-primary' : index === current ? 'bg-primary/50' : 'bg-muted')} />
          {label}
        </li>
      ))}
    </ol>
  )
}

const TASKS = ['법령·안내서·판례에서 근거 찾기', '근거가 지금도 유효한지 확인하기', '어떤 처리에 해당하는지 살펴보기', '사내 계약·동의 현황과 대조하기'] as const
// 서버는 검색→검증→분류→사내 판정을 한 번에 돌려준다. 기다리는 동안 단계를 차례로 보여준다
const TASK_INTERVAL_MS = 2500

/** 기다리는 동안 보여주는 진행 상황 */
export function ProgressPanel({ title }: { title: string }) {
  const [running, setRunning] = useState(0)
  useEffect(() => {
    const timer = setInterval(() => setRunning((n) => Math.min(n + 1, TASKS.length - 1)), TASK_INTERVAL_MS)
    return () => clearInterval(timer)
  }, [])

  return (
    <section role="status" aria-live="polite" className="flex flex-col gap-4 rounded-2xl border bg-card p-5 shadow-float">
      <h2 className="flex items-center gap-2 font-semibold">
        <Spinner className="size-5" />
        {title}
      </h2>
      <ul className="flex flex-col gap-2.5">
        {TASKS.map((task, index) => (
          <li key={task} className={cn('flex items-center gap-2.5 text-sm', index <= running ? 'text-foreground' : 'text-muted-foreground')}>
            {index < running ? (
              <span className="flex size-5 items-center justify-center rounded-full bg-primary text-primary-foreground">
                <Check className="size-3" aria-hidden />
              </span>
            ) : index === running ? (
              <Spinner className="size-5" />
            ) : (
              <span className="size-5 rounded-full border-2 border-muted" />
            )}
            {task}
          </li>
        ))}
      </ul>
    </section>
  )
}

interface ResultPanelProps {
  step: Exclude<SessionStep, { kind: 'ask' }>
  onRetryWithInfo: (extra: string) => void
  /** 사내 판정 되물음에 저장해 둔 답 */
  initialDraft: string
  onDraftChange: (text: string) => void
  /** 누가 물어봤는지. 메신저 메시지 인사에 쓴다 */
  requester: string | null
  question: string
}

/** 검토가 끝난 뒤. 판정이면 뜻과 진행 조건을 먼저 보여주고, action이 되물었으면 정보를 더해 다시 묻는다 */
export function ResultPanel({ step, onRetryWithInfo, initialDraft, onDraftChange, requester, question }: ResultPanelProps) {
  const { isManager } = useCurrentUser()

  if (step.kind === 'need-info')
    return <NeedInfoPanel question={step.question} askMessage={toAskMessage(requester, question, [{ text: step.question, choices: null }])} initialDraft={initialDraft} onDraftChange={onDraftChange} onSubmit={onRetryWithInfo} />

  const resultLink = (
    <Button asChild className="self-start">
      <Link to="/history/$sessionId" params={{ sessionId: step.sessionId }}>
        판정 결과 자세히 보기
        <ArrowRight data-icon="inline-end" aria-hidden />
      </Link>
    </Button>
  )

  if (step.kind === 'skipped') {
    return (
      <section aria-labelledby="result-title" className="flex flex-col gap-4 rounded-2xl border bg-card p-5 shadow-float">
        <h2 id="result-title" className="font-semibold">
          근거 확인까지 마쳤어요
        </h2>
        <p className="rounded-lg bg-muted p-3 text-sm">지금은 사내 현황과 대조한 판정을 할 수 없어, 근거 확인과 처리 유형 분류까지만 진행했어요. 근거 {step.evidenceCount}건을 찾았어요.</p>
        {resultLink}
      </section>
    )
  }

  const verdict = isVerdict(step.verdict) ? step.verdict : null
  return (
    <div className="flex flex-col gap-4">
      <section aria-labelledby="result-title" className="flex flex-col gap-2 rounded-2xl border bg-card p-5 shadow-float">
        <div className="flex flex-wrap items-center gap-2">
          <h2 id="result-title" className="text-lg font-semibold">
            판정 결과
          </h2>
          {verdict ? <VerdictBadge verdict={verdict} /> : <Badge variant="outline">{step.verdict}</Badge>}
        </div>
        {verdict && <p>{VERDICT_MEANING[verdict]}</p>}
        <p className="text-xs text-muted-foreground">
          쟁점 {step.issues.length}개 · 근거 {step.evidenceCount}건
        </p>
      </section>
      {verdict && <ConditionsCard verdict={verdict} actions={step.actions} issues={step.issues.map((issue) => ({ ...issue, verdict: isVerdict(issue.verdict) ? issue.verdict : null }))} />}
      {!isManager && verdict && verdict !== '가능' && <p className="text-sm text-muted-foreground">진행 전에 결과 화면에서 담당자 확인을 요청할 수 있어요.</p>}
      <div className="flex flex-wrap items-center gap-2">
        {resultLink}
        {/* 상세 화면에서 고칠 수도 있다. 여기서는 바로 보낼 수 있게 초안을 복사한다 */}
        {isManager && verdict && <CopyButton text={toReplyMessage({ requester, question, verdict, actions: step.actions, issues: step.issues })} label="메신저 답변 복사" />}
      </div>
    </div>
  )
}

interface NeedInfoPanelProps {
  question: string
  /** 요청자에게 다시 물어볼 메신저 메시지 */
  askMessage: string
  initialDraft: string
  onDraftChange: (text: string) => void
  onSubmit: (extra: string) => void
}

/**
 * action이 정보가 모자라 되물은 경우. 선택지가 없으므로 적은 내용을 처음 질문에 붙여 다시 검토한다.
 * 적는 대로 저장하므로, 요청자에게 물어보고 나중에 이어서 적어도 된다.
 */
function NeedInfoPanel({ question, askMessage, initialDraft, onDraftChange, onSubmit }: NeedInfoPanelProps) {
  const [extra, setExtra] = useState(initialDraft)
  return (
    <section aria-labelledby="need-info-title" className="flex flex-col gap-3 rounded-2xl border bg-card p-5 shadow-float">
      <Badge className="bg-secondary text-secondary-foreground">추가 정보</Badge>
      <h2 id="need-info-title" className="font-semibold">
        판정하려면 정보가 조금 더 필요해요
      </h2>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-sm">{question}</p>
        <CopyButton text={askMessage} label="요청자에게 물어볼 메시지 복사" />
      </div>
      <label htmlFor="need-info-answer" className="text-xs font-medium text-muted-foreground">
        알고 계신 내용을 적어 주세요. 처음 질문에 덧붙여 다시 검토해요. 모르는 내용은 확인한 뒤 이어서 적어도 돼요. 적은 내용은 자동으로 저장돼요.
      </label>
      <Textarea
        id="need-info-answer"
        rows={2}
        value={extra}
        onChange={(event) => {
          setExtra(event.target.value)
          onDraftChange(event.target.value)
        }}
      />
      <Button className="self-start" onClick={() => onSubmit(extra)} disabled={!extra.trim()}>
        정보를 더해 다시 검토
      </Button>
    </section>
  )
}
