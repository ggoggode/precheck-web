import { useState, type KeyboardEvent } from 'react'
import { MessagesSquare, RefreshCw, TriangleAlert } from 'lucide-react'
import { BindingBadge } from '@/entities/knowledge-base'
import { toRereviewDraft, useAskFollowup, useFollowups, type FollowupContext, type FollowupTurn } from '@/entities/session'
import { formatShortDateTime } from '@/shared/lib/date'
import { Button } from '@/shared/ui/button'
import { Spinner } from '@/shared/ui/spinner'
import { Textarea } from '@/shared/ui/textarea'

const SUGGESTIONS = ['진행 조건은 어떤 순서로 챙기면 되나요?', '요청자에게 어떻게 설명하면 좋을까요?', '근거 조항을 쉽게 풀어서 설명해 주세요.']

interface FollowupPanelProps {
  sessionId: string
  /** 판정 맥락. 2번에 세션이 없을 때(재시작 등) 이걸로 답한다 */
  context: FollowupContext
  /** 판정을 바꿀 새 사실이 나왔을 때, 그 내용을 넣어 새 검토를 시작한다 */
  onRereview: (draft: string) => void
}

/** 판정 결과에 대해 담당자가 더 묻는 칸. 판정은 바뀌지 않고, 바뀔 만한 내용이면 다시 검토하라고 알린다 */
export function FollowupPanel({ sessionId, context, onRereview }: FollowupPanelProps) {
  const turns = useFollowups(sessionId)
  const ask = useAskFollowup(sessionId)
  const [draft, setDraft] = useState('')
  const [pending, setPending] = useState<string | null>(null)

  function submit(text: string) {
    const question = text.trim()
    if (!question || ask.isPending) return
    setPending(question)
    ask.mutate(
      { question, context },
      {
        onSuccess: () => setDraft(''),
        onSettled: () => setPending(null),
      },
    )
  }

  function onKeyDown(event: KeyboardEvent<HTMLTextAreaElement>) {
    if (event.key === 'Enter' && (event.metaKey || event.ctrlKey)) submit(draft)
  }

  return (
    <section aria-labelledby="followup-title" className="flex flex-col gap-4 rounded-2xl border bg-card p-5">
      <div className="flex flex-col gap-1">
        <h2 id="followup-title" className="flex items-center gap-2 font-semibold">
          <MessagesSquare className="size-4 text-primary" aria-hidden />
          궁금한 점 더 물어보기
        </h2>
        <p className="text-sm text-muted-foreground">이 판정과 근거를 바탕으로 답해 드려요. 판정 자체는 바뀌지 않고, 조건이 달라지는 내용이면 다시 검토하도록 알려 드려요.</p>
      </div>

      {turns.length > 0 && (
        <ol className="flex flex-col gap-4">
          {turns.map((turn) => (
            <TurnItem key={turn.id} turn={turn} onRereview={() => onRereview(toRereviewDraft(context.question, turn.question))} />
          ))}
        </ol>
      )}

      {pending && (
        <div className="flex flex-col gap-2" aria-live="polite">
          <p className="max-w-[85%] self-end rounded-2xl rounded-tr-sm bg-secondary px-4 py-2.5 text-sm whitespace-pre-wrap text-secondary-foreground">{pending}</p>
          <p className="flex items-center gap-2 text-sm text-muted-foreground">
            <Spinner />
            근거를 찾아 답하는 중이에요
          </p>
        </div>
      )}

      {ask.isError && (
        <p role="alert" className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-800">
          답을 받지 못했어요. 잠시 뒤 다시 물어봐 주세요.
        </p>
      )}

      {turns.length === 0 && !pending && (
        <div className="flex flex-wrap gap-2">
          {SUGGESTIONS.map((suggestion) => (
            <button
              key={suggestion}
              type="button"
              onClick={() => submit(suggestion)}
              className="cursor-pointer rounded-full border px-3 py-1 text-sm text-muted-foreground transition-colors hover:border-primary/50 hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
            >
              {suggestion}
            </button>
          ))}
        </div>
      )}

      <div className="flex flex-col gap-2">
        <label htmlFor="followup-input" className="sr-only">
          추가 질문
        </label>
        <Textarea
          id="followup-input"
          rows={2}
          value={draft}
          onChange={(event) => setDraft(event.target.value)}
          onKeyDown={onKeyDown}
          placeholder="예) 문자 문구에는 무엇을 꼭 넣어야 하나요?"
          disabled={ask.isPending}
        />
        <Button className="self-end" onClick={() => submit(draft)} disabled={!draft.trim() || ask.isPending} title="Ctrl+Enter로도 보낼 수 있어요">
          질문하기
        </Button>
      </div>
    </section>
  )
}

function TurnItem({ turn, onRereview }: { turn: FollowupTurn; onRereview: () => void }) {
  return (
    <li className="flex flex-col gap-2">
      <p className="max-w-[85%] self-end rounded-2xl rounded-tr-sm bg-secondary px-4 py-2.5 text-sm whitespace-pre-wrap text-secondary-foreground">{turn.question}</p>
      <div className="flex max-w-[92%] flex-col gap-2.5 rounded-2xl rounded-tl-sm border bg-muted/50 px-4 py-3">
        <p className="text-sm leading-relaxed whitespace-pre-wrap">{turn.answer}</p>
        {turn.evidences.length > 0 && (
          <ul aria-label="답변 근거" className="flex flex-wrap gap-1.5">
            {turn.evidences.map((evidence) => (
              <li key={evidence.chunkId} className="flex items-center gap-1.5 rounded-md border bg-card px-2 py-1 text-xs">
                <BindingBadge binding={evidence.binding} />
                {evidence.title || evidence.chunkId}
              </li>
            ))}
          </ul>
        )}
        {turn.needsRereview && (
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-amber-300 bg-amber-50 p-3 text-sm text-amber-950">
            <p className="flex items-start gap-2">
              <TriangleAlert className="mt-0.5 size-4 shrink-0" aria-hidden />
              <span>
                판정이 바뀔 수 있어요{turn.rereviewReason ? `. ${turn.rereviewReason}` : ''}
              </span>
            </p>
            <Button size="sm" variant="outline" onClick={onRereview} className="bg-card">
              <RefreshCw aria-hidden />이 내용으로 다시 검토
            </Button>
          </div>
        )}
        <span className="text-xs text-muted-foreground">
          {formatShortDateTime(new Date(turn.askedAt))}
          {turn.demo && ' · 예시 답변'}
        </span>
      </div>
    </li>
  )
}
