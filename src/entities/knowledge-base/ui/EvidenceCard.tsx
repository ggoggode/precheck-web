import { useState } from 'react'
import { TriangleAlert } from 'lucide-react'
import { Button } from '@/shared/ui/button'
import { Skeleton } from '@/shared/ui/skeleton'
import type { EvidenceLoad } from '../hooks/useEvidences'
import { BindingBadge } from './BindingBadge'

// 이보다 길면 접어 두고 "전체 보기"로 편다
const FOLD_LENGTH = 160

/** 근거 한 건. 원문이 길면 접어 둔다 */
export function EvidenceCard({ load }: { load: EvidenceLoad }) {
  const [open, setOpen] = useState(false)
  if (load.isPending) return <Skeleton className="h-24 w-full" />
  const { evidence } = load
  if (!evidence) {
    return (
      <div className="rounded-lg border border-dashed p-3 text-sm text-muted-foreground">
        {load.notFound ? '지식베이스에서 찾을 수 없는 근거입니다' : '근거 원문을 불러오지 못했습니다'}
        <code className="ml-2 rounded bg-muted px-1.5 py-0.5 text-xs">{load.id}</code>
      </div>
    )
  }
  const long = evidence.text.length > FOLD_LENGTH
  return (
    <article className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-1.5 rounded-lg border p-3">
      <div className="pt-0.5">
        <BindingBadge binding={evidence.binding} />
      </div>
      <div className="flex min-w-0 flex-col gap-1.5">
        <h4 className="font-medium">{evidence.title}</h4>
        <p className="text-xs text-muted-foreground">{evidence.meta}</p>
        <p className={long && !open ? 'line-clamp-3 leading-relaxed' : 'leading-relaxed whitespace-pre-wrap'}>{evidence.text}</p>
        {long && (
          <Button variant="ghost" size="xs" className="self-start" onClick={() => setOpen(!open)}>
            {open ? '접기' : '전체 보기'}
          </Button>
        )}
        {evidence.outdated && (
          <p role="note" className="flex items-center gap-1.5 text-xs text-amber-900">
            <TriangleAlert className="size-3.5" aria-hidden />
            현행이 아닌 근거입니다. 바뀐 내용을 다시 확인해 주세요.
          </p>
        )}
      </div>
    </article>
  )
}
