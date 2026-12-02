import { MessageSquareShare, RotateCcw } from 'lucide-react'
import { editDocument } from '@/entities/review-request'
import { Button } from '@/shared/ui/button'
import { CopyButton } from '@/shared/ui/copy-button'

/** 고친 답변을 저장하는 문서 종류 이름 (3번 문서 종류와 겹치지 않게) */
export const MESSENGER_REPLY_KIND = 'messenger_reply'

interface ReplyMessageCardProps {
  sessionId: string
  seed: { question: string; createdAt: string }
  /** 판정으로 만든 답변 초안 */
  draft: string
  /** 담당자가 고친 답변. 없으면 초안을 쓴다 */
  edited: string | undefined
}

/** 요청자에게 사내 메신저로 보낼 답변. 고칠 수 있고, 고친 글은 바로 저장된다 */
export function ReplyMessageCard({ sessionId, seed, draft, edited }: ReplyMessageCardProps) {
  const text = edited ?? draft
  const changed = edited !== undefined && edited !== draft
  return (
    <section aria-labelledby="reply-message-title" className="flex flex-col gap-3 rounded-2xl border bg-card p-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 id="reply-message-title" className="flex items-center gap-2 font-semibold">
          <MessageSquareShare className="size-4 text-primary" aria-hidden />
          메신저로 보낼 답변
        </h2>
        <div className="flex gap-2">
          {changed && (
            <Button variant="ghost" size="sm" onClick={() => editDocument(sessionId, seed, MESSENGER_REPLY_KIND, draft)}>
              <RotateCcw aria-hidden />
              초안으로 되돌리기
            </Button>
          )}
          <CopyButton text={text} label="답변 복사" />
        </div>
      </div>
      <label htmlFor="reply-message" className="sr-only">
        메신저로 보낼 답변 고치기
      </label>
      <textarea
        id="reply-message"
        value={text}
        onChange={(event) => editDocument(sessionId, seed, MESSENGER_REPLY_KIND, event.target.value)}
        className="min-h-48 w-full rounded-lg border bg-muted/40 p-3 text-sm leading-relaxed outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/30"
      />
      <p className="text-xs text-muted-foreground">고친 내용은 바로 저장돼요. 최종 판정을 바꾸면 초안도 그 판정에 맞게 바뀌고, 직접 고친 글은 그대로 유지돼요.</p>
    </section>
  )
}
