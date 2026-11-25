import { useState } from 'react'
import { Lock } from 'lucide-react'
import { MEMO_TAGS, useAddMemo, type Memo, type MemoTag } from '@/entities/review-request'
import { canSwitchRole, useCurrentUser } from '@/entities/user'
import { cn } from 'cn'
import { formatDateTime } from '@/shared/lib/date'
import { Badge } from '@/shared/ui/badge'
import { Button } from '@/shared/ui/button'
import { Textarea } from '@/shared/ui/textarea'

const TAG_CLASS: Record<MemoTag, string> = {
  '확인 필요': 'bg-amber-100 text-amber-900',
  '승인 근거': 'bg-emerald-100 text-emerald-800',
  참고: 'bg-muted text-muted-foreground',
}

interface MemoPanelProps {
  sessionId: string
  seed: { question: string; createdAt: string }
  memos: Memo[]
}

/** 담당자 메모. 판단 근거나 더 확인할 점을 남긴다. 직원 기능을 켜도 직원에게는 보이지 않는다 */
export function MemoPanel({ sessionId, seed, memos }: MemoPanelProps) {
  const { user } = useCurrentUser()
  const [draft, setDraft] = useState('')
  const [tag, setTag] = useState<MemoTag>('확인 필요')
  const adding = useAddMemo(sessionId)

  function add() {
    const text = draft.trim()
    if (!text) return
    // 저장에 실패하면 적은 글을 지우지 않는다
    adding.mutate({ seed, by: user, text, tag }, { onSuccess: () => setDraft('') })
  }

  return (
    <aside aria-labelledby="memo-title" className="flex flex-col gap-3 rounded-xl border bg-muted/60 p-4">
      <div className="flex items-center justify-between">
        <h2 id="memo-title" className="font-semibold">
          담당자 메모
        </h2>
        <span className="text-xs text-muted-foreground">{memos.length}개</span>
      </div>
      {/* 직원 기능을 켰을 때만 의미가 있는 안내 */}
      {canSwitchRole && (
        <p className="flex items-center gap-1 text-xs text-muted-foreground">
          <Lock className="size-3" aria-hidden />
          직원에게는 보이지 않아요
        </p>
      )}
      {memos.length > 0 && (
        <ul className="flex flex-col gap-2">
          {memos.map((memo) => (
            <li key={memo.id} className="flex flex-col gap-1.5 rounded-lg bg-card p-3">
              <span className="flex items-center justify-between gap-2 text-xs text-muted-foreground">
                <strong className="text-foreground">{memo.author}</strong>
                {formatDateTime(new Date(memo.at))}
              </span>
              <p className="text-sm whitespace-pre-wrap">{memo.text}</p>
              <Badge className={cn('self-start', TAG_CLASS[memo.tag])}>{memo.tag}</Badge>
            </li>
          ))}
        </ul>
      )}
      <label htmlFor="memo-input" className="sr-only">
        메모 입력
      </label>
      <Textarea id="memo-input" rows={3} value={draft} onChange={(event) => setDraft(event.target.value)} placeholder="판단 근거, 추가로 확인할 점" className="bg-card" />
      <div role="group" aria-label="메모 태그" className="flex flex-wrap gap-1.5">
        {MEMO_TAGS.map((value) => (
          <button
            key={value}
            type="button"
            aria-pressed={tag === value}
            onClick={() => setTag(value)}
            className={cn(
              'cursor-pointer rounded-full border px-2.5 py-0.5 text-xs transition-colors focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none',
              tag === value ? 'border-primary bg-accent font-medium text-accent-foreground' : 'bg-card text-muted-foreground hover:text-foreground',
            )}
          >
            {value}
          </button>
        ))}
      </div>
      <Button variant="outline" onClick={add} disabled={!draft.trim() || adding.isPending}>
        {adding.isPending ? '남기는 중…' : '메모 남기기'}
      </Button>
      {adding.isError && (
        <p role="alert" className="text-xs text-destructive">
          메모를 남기지 못했습니다. 판정 서버가 켜져 있는지 확인하고 다시 눌러 주세요.
        </p>
      )}
    </aside>
  )
}
