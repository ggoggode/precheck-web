import type { KeyboardEvent, RefObject } from 'react'
import { ArrowRight, MessageSquareText } from 'lucide-react'
import { Button } from '@/shared/ui/button'
import { Input } from '@/shared/ui/input'

const EXAMPLES = [
  '제휴사에 이벤트 당첨자 정보를 넘기고 문자도 보내려고요',
  '상담 녹취를 해외 클라우드에 보관해도 되나요?',
  'B고객센터가 상담 요약을 하위 업체에 다시 맡겨도 되나요?',
]

interface QuestionComposerProps {
  value: string
  onChange: (value: string) => void
  /** 누가 물어봤는지 (선택). 사내 메신저로 받은 질문이면 요청자를 적어 둔다 */
  requester: string
  onRequesterChange: (value: string) => void
  onSubmit: () => void
  inputRef?: RefObject<HTMLTextAreaElement | null>
}

/** 가운데 큰 입력칸. 받은 질문을 붙여 넣고 "검토하기"를 누른다. Ctrl(⌘)+Enter로도 보낸다 */
export function QuestionComposer({ value, onChange, requester, onRequesterChange, onSubmit, inputRef }: QuestionComposerProps) {
  const canSubmit = value.trim().length > 0

  function onKeyDown(event: KeyboardEvent<HTMLTextAreaElement>) {
    if (event.key === 'Enter' && (event.metaKey || event.ctrlKey) && canSubmit) onSubmit()
  }

  return (
    <div className="flex w-full flex-col gap-4">
      <div className="relative">
        {/* 입력칸 뒤의 원형 그라데이션. 한 가지 색만 쓴다 */}
        <div aria-hidden className="pointer-events-none absolute -inset-x-16 -inset-y-12 rounded-full bg-[radial-gradient(closest-side,var(--brand-glow),transparent)]" />
        <div className="relative flex flex-col gap-2 rounded-2xl border bg-card p-4 shadow-float focus-within:border-primary/60">
          <label htmlFor="precheck-question" className="sr-only">
            검토요청 내용
          </label>
          <textarea
            id="precheck-question"
            ref={inputRef}
            rows={4}
            value={value}
            onChange={(event) => onChange(event.target.value)}
            onKeyDown={onKeyDown}
            placeholder="궁금한 개인정보 처리 규정을 질문해 주세요. 직원에게 받은 질문을 그대로 붙여 넣어도 돼요. 예) 제휴사에 당첨자 정보를 넘기고 문자도 보내려고요"
            className="min-h-24 w-full resize-none bg-transparent text-base leading-relaxed outline-none placeholder:text-muted-foreground"
          />
          <div className="flex items-center justify-between gap-3 border-t pt-3">
            <label className="flex min-w-0 items-center gap-2 text-xs text-muted-foreground">
              <span className="shrink-0">요청자 (선택)</span>
              <Input value={requester} onChange={(event) => onRequesterChange(event.target.value)} placeholder="예) 마케팅팀 홍길동" className="h-8 w-48" />
            </label>
            <Button size="lg" className="ml-auto px-4" onClick={onSubmit} disabled={!canSubmit} title="Ctrl+Enter로도 보낼 수 있어요">
              검토하기
              <ArrowRight data-icon="inline-end" aria-hidden />
            </Button>
          </div>
        </div>
      </div>
      <div className="relative flex flex-wrap justify-center gap-2">
        {EXAMPLES.map((example) => (
          <button
            key={example}
            type="button"
            onClick={() => onChange(example)}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border bg-card px-3 py-1.5 text-sm text-muted-foreground transition-colors hover:border-primary/40 hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
          >
            <MessageSquareText className="size-3.5" aria-hidden />
            {example}
          </button>
        ))}
      </div>
    </div>
  )
}
