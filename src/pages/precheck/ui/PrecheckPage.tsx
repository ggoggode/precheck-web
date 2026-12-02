import { useRef, useState } from 'react'
import { Link, useNavigate } from '@tanstack/react-router'
import { saveDemoReview, useRefreshReviews } from '@/entities/review'
import { useRecordReview } from '@/entities/review-request'
import {
  discardPausedReview,
  readPausedReview,
  savePausedDraft,
  savePausedReview,
  useAnswerSession,
  toAskMessage,
  useStartSession,
  withExtraInfo,
  type PausedReview,
  type SessionResult,
  type SessionStep,
} from '@/entities/session'
import { useCurrentUser } from '@/entities/user'
import { AnswerForm } from '@/features/answer-questions'
import { QuestionComposer } from '@/features/send-question'
import { ApiError } from '@/shared/api/http'
import { Badge } from '@/shared/ui/badge'
import { Button } from '@/shared/ui/button'
import { PrecheckHome } from './PrecheckHome'
import { ProgressPanel, ResultPanel, StepBar } from './PrecheckPanels'

/** 화면 단계. reading은 첫 질문을, judging은 되묻기 답을 보내고 기다리는 중 */
type Stage = 'idle' | 'reading' | 'ask' | 'judging' | 'done' | 'error'

/** 멈춘 검토에서 화면 상태를 되살린다 */
function fromPaused(paused: PausedReview | null) {
  if (!paused) return null
  const step: SessionStep =
    paused.kind === 'ask'
      ? { kind: 'ask', sessionId: paused.sessionId, known: paused.known, questions: paused.questions }
      : { kind: 'need-info', sessionId: paused.sessionId, question: paused.needInfoQuestion, missing: [] }
  return {
    question: paused.question,
    requester: paused.requester ?? '',
    stage: (paused.kind === 'ask' ? 'ask' : 'done') as Stage,
    step,
    demo: paused.demo,
    round: paused.kind === 'ask' ? paused.round : 0,
    answers: paused.kind === 'ask' ? paused.answers : {},
    draft: paused.kind === 'need-info' ? paused.draft : '',
  }
}

/**
 * 검토요청 화면. resumeId가 있으면 멈춘 검토를 이어서 한다. initialDraft가 있으면 입력칸에 넣고 시작한다.
 * 되묻기에 답하는 동안 적은 내용은 바로 저장되므로, 다른 사람에게 물어보고 나중에 돌아와도 된다.
 */
export function PrecheckPage({ resumeId, initialDraft }: { resumeId?: string; initialDraft?: string }) {
  const { user } = useCurrentUser()
  const start = useStartSession()
  const answer = useAnswerSession()
  const refreshReviews = useRefreshReviews()
  const navigate = useNavigate()
  const { recordReview, requesterSave } = useRecordReview()
  const inputRef = useRef<HTMLTextAreaElement>(null)
  // 처음 그릴 때 한 번만 읽는다 (페이지는 resumeId마다 새로 그려진다)
  const [resumed] = useState(() => fromPaused(resumeId ? readPausedReview(resumeId) : null))

  const [draft, setDraft] = useState(initialDraft ?? '')
  // 누가 물어봤는지 (선택). 사내 메신저로 받은 질문이면 적어 둔다
  const [requester, setRequester] = useState(resumed?.requester ?? '')
  const [question, setQuestion] = useState(resumed?.question ?? '')
  const requesterOrNull = requester.trim() || null
  const [stage, setStage] = useState<Stage>(resumed?.stage ?? 'idle')
  const [step, setStep] = useState<SessionStep | null>(resumed?.step ?? null)
  const [demo, setDemo] = useState(resumed?.demo ?? false)
  const [round, setRound] = useState(resumed?.round ?? 0)
  const [error, setError] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(resumed ? '저장해 둔 검토를 이어서 진행할게요.' : null)

  function finish(result: SessionResult, asked: string, answers: Record<string, string>, nextRound: number) {
    const next = result.step
    setStep(next)
    setDemo(result.demo)
    if (next.kind === 'ask') {
      setRound(nextRound)
      setStage('ask')
      savePausedReview({ kind: 'ask', sessionId: next.sessionId, question: asked, requester: requesterOrNull, demo: result.demo, known: next.known, questions: next.questions, round: nextRound, answers: {} })
      return
    }
    setStage('done')
    if (next.kind === 'need-info') {
      // 정보를 더 적어야 끝난다. 나중에 이어서 할 수 있게 남긴다
      savePausedReview({ kind: 'need-info', sessionId: next.sessionId, question: asked, requester: requesterOrNull, demo: result.demo, needInfoQuestion: next.question, draft: '' })
    } else {
      discardPausedReview(next.sessionId)
    }
    recordReview({ sessionId: next.sessionId, question: asked, author: user, verdict: next.kind === 'judged' ? next.verdict : null, demo: result.demo, requester: requesterOrNull })
    if (result.demo && next.kind === 'judged') saveDemoReview(next.sessionId, asked, answers.counterparty_name ?? null)
    void refreshReviews()
  }

  function fail(cause: unknown) {
    setError(cause instanceof ApiError && cause.status === 0 ? '지금 연결이 원활하지 않아요.' : '검토하는 중에 문제가 생겼어요.')
    setStage('error')
  }

  function submitQuestion(text: string) {
    const asked = text.trim()
    if (!asked) return
    setQuestion(asked)
    setRound(0)
    setStep(null)
    setError(null)
    requesterSave.reset()
    setStage('reading')
    start.mutate(asked, { onSuccess: (result) => finish(result, asked, {}, 1), onError: fail })
  }

  function submitAnswers(answers: Record<string, string>) {
    if (step?.kind !== 'ask') return
    const sessionId = step.sessionId
    setNotice(null)
    setStage('judging')
    answer.mutate(
      { sessionId, answers },
      {
        onSuccess: (result) => finish(result, question, answers, round + 1),
        onError: (cause) => {
          // 2번이 재시작돼 세션이 사라졌다. 처음 질문으로 다시 검토한다 (적은 답은 다시 물어본다)
          // 이미 판정이 끝난 검토에 답을 또 보냈다 (다른 탭에서 먼저 끝냈거나 두 번 눌렀다). 다시 돌리면 같은 검토가 두 번 남으니 끝난 결과를 보여 준다
          if (cause instanceof ApiError && cause.status === 409) {
            discardPausedReview(sessionId)
            void refreshReviews()
            void navigate({ to: '/history/$sessionId', params: { sessionId } })
            return
          }
          if (cause instanceof ApiError && cause.status === 404) {
            discardPausedReview(sessionId)
            setNotice('시간이 지나 검토가 끊겼어요. 처음 질문으로 다시 검토할게요.')
            submitQuestion(question)
            return
          }
          fail(cause)
        },
      },
    )
  }

  /** 3번이 되물은 것에 답을 적어 다시 검토한다. 처음 질문에 붙여 새 세션으로 보낸다 */
  function retryWithInfo(extra: string) {
    if (step?.kind === 'need-info') discardPausedReview(step.sessionId)
    setNotice(null)
    submitQuestion(withExtraInfo(question, extra))
  }

  function edit() {
    setDraft(question)
    setNotice(null)
    setStage('idle')
    setTimeout(() => inputRef.current?.focus(), 0)
  }

  if (stage === 'idle') {
    return (
      <PrecheckHome>
        <QuestionComposer value={draft} onChange={setDraft} requester={requester} onRequesterChange={setRequester} onSubmit={() => submitQuestion(draft)} inputRef={inputRef} />
      </PrecheckHome>
    )
  }

  return (
    <div className="mx-auto flex max-w-3xl flex-col gap-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <StepBar stage={stage} />
        {demo && (
          <Badge variant="outline" role="status">
            예시 화면 · 실제 판정이 아니에요
          </Badge>
        )}
      </div>

      <div className="flex items-start justify-end gap-2">
        {(stage === 'ask' || stage === 'done' || stage === 'error') && (
          <Button variant="ghost" size="sm" onClick={edit}>
            {stage === 'done' ? '새로 검토' : '수정'}
          </Button>
        )}
        <div className="flex max-w-[80%] flex-col items-end gap-1">
          {requesterOrNull && <span className="text-xs text-muted-foreground">요청자 · {requesterOrNull}</span>}
          <p className="rounded-2xl rounded-tr-sm bg-secondary px-4 py-2.5 whitespace-pre-wrap text-secondary-foreground">{question}</p>
        </div>
      </div>

      {notice && (
        <p role="status" className="rounded-lg bg-accent px-3 py-2 text-sm text-accent-foreground">
          {notice}
        </p>
      )}

      {/* 판정은 끝났지만 요청자를 3번에 저장하지 못했다. 그대로 두면 다른 PC의 검토함에서 요청자가 비어 보인다 */}
      {stage === 'done' && requesterSave.failed && requesterOrNull && (
        <div role="alert" className="flex items-center justify-between gap-4 rounded-lg border border-destructive/30 bg-destructive/5 p-4">
          <p className="text-sm">
            요청자({requesterOrNull})를 저장하지 못했어요. 지금은 이 기기에서만 보여요. 잠시 뒤 다시 저장해 주세요.
          </p>
          <Button variant="outline" size="sm" onClick={requesterSave.retry} disabled={requesterSave.retrying}>
            {requesterSave.retrying ? '저장 중…' : '다시 저장'}
          </Button>
        </div>
      )}

      {stage === 'reading' && <ProgressPanel title="요청을 읽고 판단에 필요한 정보를 확인하고 있어요" />}
      {stage === 'judging' && <ProgressPanel title="근거를 찾고 판정하고 있어요" />}

      {stage === 'ask' && step?.kind === 'ask' && (
        // 되묻기가 다시 오면 새 질문으로 답 칸을 비운다
        <AnswerForm
          key={`${step.sessionId}-${round}`}
          known={step.known}
          questions={step.questions}
          round={round}
          pending={answer.isPending}
          initialAnswers={resumed?.step.sessionId === step.sessionId && resumed.round === round ? resumed.answers : undefined}
          onChange={(answers) => savePausedDraft(step.sessionId, { answers })}
          askMessage={toAskMessage(requesterOrNull, question, step.questions)}
          onSubmit={submitAnswers}
        />
      )}

      {stage === 'done' && step && step.kind !== 'ask' && (
        <ResultPanel
          step={step}
          onRetryWithInfo={retryWithInfo}
          initialDraft={resumed?.step.sessionId === step.sessionId ? resumed.draft : ''}
          onDraftChange={(text) => savePausedDraft(step.sessionId, { draft: text })}
          requester={requesterOrNull}
          question={question}
        />
      )}

      {stage === 'error' && (
        <section role="alert" className="flex flex-col gap-3 rounded-2xl border border-destructive/30 bg-destructive/5 p-5">
          <h2 className="font-semibold">검토를 마치지 못했어요</h2>
          <p className="text-sm">{error} 잠시 뒤 다시 시도해 주세요.</p>
          <div className="flex gap-2">
            <Button onClick={() => submitQuestion(question)}>다시 시도</Button>
            <Button variant="outline" onClick={edit}>
              요청 수정
            </Button>
          </div>
        </section>
      )}

      {(stage === 'ask' || stage === 'done') && (
        <p className="text-center text-sm text-muted-foreground">
          {stage === 'ask' || step?.kind === 'need-info' ? '적은 내용은 자동으로 저장돼요. 나중에 첫 화면이나 ' : '지난 검토는 '}
          <Link to="/history" className="text-primary underline-offset-4 hover:underline">
            검토함
          </Link>
          {stage === 'ask' || step?.kind === 'need-info' ? '에서 이어서 할 수 있어요.' : '에서 다시 볼 수 있어요.'}
        </p>
      )}
    </div>
  )
}
