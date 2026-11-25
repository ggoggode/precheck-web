import { useState } from 'react'
import { Check, Send } from 'lucide-react'
import { VerdictBadge, isVerdict, type Verdict } from '@/entities/review'
import { DONE_STATUS, INITIAL_STATUS, useRequestConfirm, type ConfirmRequest, type ProcessState } from '@/entities/review-request'
import { useCurrentUser } from '@/entities/user'
import { cn } from 'cn'
import { formatDateTime } from '@/shared/lib/date'
import { Button } from '@/shared/ui/button'
import { Textarea } from '@/shared/ui/textarea'

interface ConfirmRequestPanelProps {
  sessionId: string
  /** 기록이 없을 때 새로 만들 내용 */
  seed: { question: string; createdAt: string }
  request: ConfirmRequest | null
  /** 담당자 처리. 요청 뒤 진행 상황과 최종 판정을 여기서 읽는다 */
  process: ProcessState | null
  aiVerdict: Verdict | null
}

const TRACK = ['요청함', '담당자 확인 중', '확인 완료'] as const

/** 직원 화면(직원 기능을 켰을 때만): 판정을 담당자에게 한 번 더 확인받는다. 요청한 뒤에는 진행 상황과 회신을 보여준다 */
export function ConfirmRequestPanel({ sessionId, seed, request, process, aiVerdict }: ConfirmRequestPanelProps) {
  const { user } = useCurrentUser()
  const [message, setMessage] = useState('')
  const requesting = useRequestConfirm(sessionId)

  if (!request) {
    const suggested = aiVerdict !== '가능'
    return (
      <section aria-labelledby="confirm-title" className="flex flex-col gap-3 rounded-xl border border-primary/30 bg-accent/60 p-4">
        <div className="flex flex-col gap-1">
          <h2 id="confirm-title" className="font-semibold">
            {suggested ? '진행 전에 담당자 확인을 받아 보세요' : '필요하면 담당자 확인을 받을 수 있어요'}
          </h2>
          <p className="text-sm text-muted-foreground">
            {suggested
              ? `${aiVerdict ?? '판정 결과'}이라 개인정보 담당자가 판정과 해야 할 일을 한 번 더 확인하는 것이 좋습니다.`
              : '가능으로 나왔지만 확실히 하고 싶으면 담당자에게 확인을 요청하세요.'}
          </p>
        </div>
        <label htmlFor="confirm-message" className="text-xs font-medium">
          담당자에게 남길 말 (선택)
        </label>
        <Textarea id="confirm-message" rows={2} value={message} onChange={(event) => setMessage(event.target.value)} placeholder="예) 이번 주 금요일 발송 예정이에요." className="bg-card" />
        <Button className="self-start" disabled={requesting.isPending} onClick={() => requesting.mutate({ seed, by: user, message: message.trim() })}>
          <Send data-icon="inline-start" aria-hidden />
          담당자 확인 요청
        </Button>
        {requesting.isError && (
          <p role="alert" className="text-sm text-destructive">
            요청하지 못했습니다. 판정 서버가 켜져 있는지 확인하고 다시 눌러 주세요.
          </p>
        )}
      </section>
    )
  }

  const status = process?.status ?? INITIAL_STATUS
  const reached = status === DONE_STATUS ? 2 : status === INITIAL_STATUS ? 0 : 1
  const title = status === DONE_STATUS ? '담당자 확인이 끝났어요' : status === '요청자 확인 중' ? '담당자가 추가로 확인할 게 있어요' : '담당자에게 확인을 요청했어요'
  return (
    <section aria-labelledby="confirm-title" className="flex flex-col gap-3 rounded-xl border bg-card p-4">
      <h2 id="confirm-title" className="font-semibold">
        {title}
      </h2>
      <ol aria-label="확인 진행" className="grid grid-cols-3 gap-2">
        {TRACK.map((label, index) => (
          <li key={label} aria-current={index === reached ? 'step' : undefined} className={cn('flex flex-col gap-1.5 text-xs', index <= reached ? 'font-medium text-foreground' : 'text-muted-foreground')}>
            <span className={cn('h-1 rounded-full', index <= reached ? 'bg-primary' : 'bg-muted')} />
            {label}
          </li>
        ))}
      </ol>
      {status === DONE_STATUS && (
        <div className="flex flex-col gap-2 rounded-lg bg-muted p-3">
          <div className="flex flex-wrap items-center gap-2 text-sm">
            <Check className="size-4 text-primary" aria-hidden />
            <strong>최종 판정</strong>
            {isVerdict(process?.finalVerdict) && <VerdictBadge verdict={process.finalVerdict} />}
            <span className="text-xs text-muted-foreground">
              {process?.savedBy ?? '담당자'}{process && ` · ${formatDateTime(new Date(process.savedAt))}`}
            </span>
          </div>
          <p className="text-sm leading-relaxed whitespace-pre-wrap">{request.reply ?? '담당자가 판정을 확인했습니다.'}</p>
        </div>
      )}
    </section>
  )
}
