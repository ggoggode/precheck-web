import { useState } from 'react'
import { MAX_ASK_ROUNDS, toAnswerPayload, type AskQuestion, type KnownSlot } from '@/entities/session'
import { cn } from 'cn'
import { Badge } from '@/shared/ui/badge'
import { Button } from '@/shared/ui/button'
import { CopyButton } from '@/shared/ui/copy-button'
import { Input } from '@/shared/ui/input'

interface AnswerFormProps {
  known: KnownSlot[]
  questions: AskQuestion[]
  /** 몇 번째 되묻기인지 (1부터) */
  round: number
  pending: boolean
  /** 저장해 둔 답으로 시작할 때 */
  initialAnswers?: Record<string, string>
  /** 답이 바뀔 때마다 불린다. 임시저장에 쓴다 */
  onChange?: (answers: Record<string, string>) => void
  /** 모르는 걸 요청자에게 다시 물어볼 메신저 메시지. 주면 복사 버튼을 보여준다 */
  askMessage?: string
  onSubmit: (answers: Record<string, string>) => void
}

/** session이 되물은 질문에 답한다. 보기는 고르고, 이름 같은 것은 적는다. 모르면 비워도 된다. 적는 대로 onChange로 알린다 */
export function AnswerForm({ known, questions, round, pending, initialAnswers, onChange, askMessage, onSubmit }: AnswerFormProps) {
  const [answers, setAnswers] = useState<Record<string, string>>(initialAnswers ?? {})
  const set = (slot: string, value: string) => {
    const next = { ...answers, [slot]: value }
    setAnswers(next)
    onChange?.(next)
  }
  const submit = (skip: boolean) => onSubmit(toAnswerPayload(questions, answers, skip))

  return (
    <section aria-labelledby="answer-title" className="flex flex-col gap-5 rounded-2xl border bg-card p-5 shadow-float">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex flex-col gap-2">
          <Badge className="bg-secondary text-secondary-foreground">추가 정보</Badge>
          <h2 id="answer-title" className="text-lg font-semibold">
            정확히 판단하려면 {questions.length > 1 ? `${questions.length}가지` : '한 가지'}만 더 알려 주세요
          </h2>
        </div>
        <span className="text-sm text-muted-foreground">
          추가 질문 <strong className="text-primary tabular-nums">{Math.min(round, MAX_ASK_ROUNDS)}</strong> / {MAX_ASK_ROUNDS}회
        </span>
      </div>

      <ul aria-label="지금까지 파악한 정보" className="flex flex-wrap gap-1.5">
        {known.map((slot) => (
          <li key={slot.slot} className="rounded-full bg-muted px-2.5 py-1 text-xs">
            <span className="text-muted-foreground">{slot.label}</span> · {slot.value}
          </li>
        ))}
        {questions.map((q) => (
          <li key={q.slot} className="rounded-full border border-dashed border-primary/50 px-2.5 py-1 text-xs text-primary">
            {q.label} · 확인 필요
          </li>
        ))}
      </ul>

      <div className="flex flex-col gap-4">
        {questions.map((q) =>
          q.choices ? (
            <div key={q.slot} role="group" aria-labelledby={`q-${q.slot}`} className="flex flex-col gap-2">
              <p id={`q-${q.slot}`} className="font-medium">
                {q.text}
              </p>
              <div className="flex flex-wrap gap-2">
                {q.choices.map((choice) => {
                  const selected = answers[q.slot] === choice.value
                  return (
                    <button
                      key={choice.value}
                      type="button"
                      aria-pressed={selected}
                      onClick={() => set(q.slot, choice.value)}
                      className={cn(
                        'cursor-pointer rounded-lg border px-3 py-1.5 text-sm transition-colors focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none',
                        selected ? 'border-primary bg-accent font-medium text-accent-foreground' : 'hover:border-primary/40',
                      )}
                    >
                      {choice.label}
                    </button>
                  )
                })}
              </div>
            </div>
          ) : (
            <div key={q.slot} className="flex flex-col gap-2">
              <label htmlFor={`q-${q.slot}`} className="font-medium">
                {q.text}
              </label>
              <Input
                id={`q-${q.slot}`}
                value={answers[q.slot] ?? ''}
                placeholder={q.placeholder ?? undefined}
                onChange={(event) => set(q.slot, event.target.value)}
                onKeyDown={(event) => event.key === 'Enter' && !pending && submit(false)}
                className="h-9 max-w-md"
              />
            </div>
          ),
        )}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 border-t pt-4">
        <p className="text-xs text-muted-foreground">
          모르는 내용은 요청자에게 물어본 뒤 이어서 답해도 돼요. 적은 내용은 자동으로 저장돼요. 추가 질문이 {MAX_ASK_ROUNDS}회를 넘으면 지금까지의 정보로 검토해요.
        </p>
        <div className="ml-auto flex flex-wrap gap-2">
          {askMessage && <CopyButton text={askMessage} label="요청자에게 물어볼 메시지 복사" />}
          <Button variant="outline" onClick={() => submit(true)} disabled={pending}>
            모르겠어요
          </Button>
          <Button onClick={() => submit(false)} disabled={pending}>
            답변 보내기
          </Button>
        </div>
      </div>
    </section>
  )
}
