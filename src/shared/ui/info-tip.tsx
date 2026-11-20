import { useState, type ReactNode } from 'react'
import { Info } from 'lucide-react'
import { Tooltip, TooltipContent, TooltipTrigger } from './tooltip'

/**
 * 제목 옆에 두는 도움말 버튼. 마우스를 올리거나, 누르거나, 키보드로 초점을 주면 설명이 뜬다.
 * 화면에 항상 적어 두기에는 긴 보충 설명에 쓴다.
 * 설명을 여러 줄로 나누려면 children에 <p>를 여러 개 넣는다.
 */
export function InfoTip({ label, children }: { label: string; children: ReactNode }) {
  const [open, setOpen] = useState(false)
  return (
    <Tooltip open={open} onOpenChange={setOpen}>
      <TooltipTrigger
        type="button"
        aria-label={label}
        // 올려야 뜬다는 것을 모르는 사람은 눌러 본다. 눌러도 열리게 한다
        onClick={() => setOpen(true)}
        className="inline-flex size-6 cursor-pointer items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none data-[state=delayed-open]:bg-muted data-[state=instant-open]:bg-muted"
      >
        <Info className="size-4" aria-hidden />
      </TooltipTrigger>
      <TooltipContent side="right" className="flex max-w-96 flex-col break-keep items-start gap-0 py-2 leading-relaxed font-normal">
        {children}
      </TooltipContent>
    </Tooltip>
  )
}
