import type { ReactNode } from 'react'
import { InfoTip } from './info-tip'

/** 구역 제목. 긴 설명은 hint로 넘기면 제목 옆 도움말 버튼에 들어간다 */
export function SectionHeading({ id, title, count, hint, action }: { id: string; title: string; count?: ReactNode; hint?: ReactNode; action?: ReactNode }) {
  return (
    <div className="flex items-center gap-1.5">
      <h2 id={id} className="text-lg font-medium">
        {title}
      </h2>
      {hint && <InfoTip label={`${title} 설명`}>{hint}</InfoTip>}
      {count && <span className="ml-1 text-sm text-muted-foreground">{count}</span>}
      {action && <div className="ml-auto">{action}</div>}
    </div>
  )
}
