import { useState } from 'react'
import { Check } from 'lucide-react'
import { VERDICTS, type Verdict } from '@/entities/review'
import { DONE_STATUS, finalVerdictOnSave, INITIAL_STATUS, PROCESS_STATUSES, useSaveProcess, type ConfirmRequest, type ProcessState, type ProcessStatus } from '@/entities/review-request'
import { useCurrentUser } from '@/entities/user'
import { cn } from 'cn'
import { formatDateTime } from '@/shared/lib/date'
import { Button } from '@/shared/ui/button'

interface ProcessPanelProps {
  sessionId: string
  /** 이 브라우저에 기록이 없을 때 새로 만들 내용 */
  seed: { question: string; createdAt: string }
  /** 지금까지 저장한 처리. 없으면 답변 대기 */
  process: ProcessState | null
  /** 직원의 확인 요청 (직원 기능을 켰을 때만) */
  request: ConfirmRequest | null
  aiVerdict: Verdict | null
  /** 완료할 때 요청자에게 보낼 회신문 (담당자가 고친 글이 있으면 그것) */
  reply: string | null
}

/** 담당자가 AI 판정을 확인하고 처리 상태와 최종 판정을 저장한다 */
export function ProcessPanel(props: ProcessPanelProps) {
  // 저장한 뒤 폼을 새 값으로 다시 시작해도 안내 문구는 남도록 여기서 들고 있는다
  const [notice, setNotice] = useState('')
  return <ProcessForm key={props.process?.savedAt ?? 'new'} {...props} notice={notice} setNotice={setNotice} />
}

function ProcessForm({ sessionId, seed, process, request, aiVerdict, reply, notice, setNotice }: ProcessPanelProps & { notice: string; setNotice: (text: string) => void }) {
  const { user } = useCurrentUser()
  const savedStatus: ProcessStatus = process?.status ?? INITIAL_STATUS
  const savedFinal = process?.finalVerdict ?? null
  const [status, setStatus] = useState<ProcessStatus>(savedStatus)
  const [chosen, setChosen] = useState<string>(savedFinal ?? '')
  const dirty = status !== savedStatus || (chosen || null) !== savedFinal
  const done = status === DONE_STATUS
  // 확인 요청이 있으면 완료할 때 회신문을 기록에 남긴다. 요청자는 이 화면에서 본다 (메신저 전송은 없다)
  const replies = done && request !== null
  const saving = useSaveProcess(sessionId)

  function save() {
    const finalVerdict = finalVerdictOnSave(status, chosen || null, aiVerdict)
    setNotice('')
    saving.mutate(
      { seed, status, finalVerdict, reply: replies ? reply : (request?.reply ?? null), by: user },
      { onSuccess: () => setNotice(replies ? '답변 완료로 저장하고 회신을 남겼어요. 메신저로는 보내지 않으니 직접 전달해 주세요' : done ? '답변 완료로 저장했어요' : '검토 상태를 저장했어요') },
    )
  }

  return (
    <section aria-labelledby="process-title" className="flex flex-col gap-4 rounded-xl border bg-muted/60 p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 id="process-title" className="font-semibold">
          담당자 확인
        </h2>
        <span className="text-xs text-muted-foreground">
          {request && `${request.requestedBy.dept} ${request.requestedBy.name} · ${formatDateTime(new Date(request.requestedAt))} 요청`}
          {request && process?.savedBy && ' · '}
          {process?.savedBy && `마지막 저장 ${process.savedBy} · ${formatDateTime(new Date(process.savedAt))}`}
          {!request && !process && 'AI 판정을 확인하고 최종 판정을 남겨 주세요. 요청자에게 다시 물어보는 중이라면 요청자 확인 중으로 두시면 돼요'}
        </span>
      </div>
      {request?.message && (
        <p className="rounded-lg bg-card p-3 text-sm">
          <strong className="mr-1.5">요청자 메모</strong>
          {request.message}
        </p>
      )}
      <div className="flex flex-wrap items-end gap-4">
        <div className="flex flex-col gap-1.5">
          <span id="status-label" className="text-xs font-medium text-muted-foreground">
            검토 상태
          </span>
          <div role="radiogroup" aria-labelledby="status-label" className="inline-flex rounded-lg border bg-card p-0.5">
            {PROCESS_STATUSES.map((value) => (
              <button
                key={value}
                type="button"
                role="radio"
                aria-checked={status === value}
                onClick={() => {
                  setStatus(value)
                  setNotice('')
                }}
                className={cn(
                  'cursor-pointer rounded-md px-3 py-1 text-sm transition-colors focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none',
                  status === value ? 'bg-primary font-medium text-primary-foreground' : 'text-muted-foreground hover:text-foreground',
                )}
              >
                {value}
              </button>
            ))}
          </div>
        </div>
        <div className="flex flex-col gap-1.5">
          <label htmlFor="final-verdict" className="text-xs font-medium text-muted-foreground">
            최종 판정
          </label>
          <select
            id="final-verdict"
            value={chosen}
            onChange={(event) => {
              setChosen(event.target.value)
              setNotice('')
            }}
            className="h-8 cursor-pointer rounded-lg border bg-card px-2 text-sm focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
          >
            <option value="">AI 판정 그대로{aiVerdict ? ` (${aiVerdict})` : ''}</option>
            {VERDICTS.map((verdict) => (
              <option key={verdict} value={verdict}>
                {verdict}
              </option>
            ))}
          </select>
        </div>
        <div className="ml-auto flex items-center gap-3">
          {dirty && <span className="text-xs text-amber-900">저장하지 않은 변경이 있어요</span>}
          <Button onClick={save} disabled={!dirty || saving.isPending}>
            {saving.isPending ? '저장 중…' : replies ? '답변 완료하고 회신 남기기' : done ? '답변 완료로 저장' : '저장'}
          </Button>
        </div>
      </div>
      {saving.isError && (
        <p role="alert" className="text-sm text-destructive">
          저장하지 못했어요. 잠시 뒤 다시 시도해 주세요.
        </p>
      )}
      {notice && (
        <p role="status" className="flex items-center gap-1.5 text-sm text-emerald-800">
          <Check className="size-4" aria-hidden />
          {notice}
        </p>
      )}
    </section>
  )
}
