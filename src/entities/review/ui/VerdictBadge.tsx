import { Badge } from '@/shared/ui/badge'
import { VERDICT_TONE, type Verdict, type VerdictTone } from '../model/verdict'

const TONE_CLASS: Record<VerdictTone, string> = {
  positive: 'bg-emerald-100 text-emerald-800',
  caution: 'bg-amber-100 text-amber-900',
  negative: 'bg-red-100 text-red-800',
  neutral: 'bg-slate-200 text-slate-800',
}

/** 판정 배지. count를 주면 "가능 2건"처럼 건수를 함께 적는다 */
export function VerdictBadge({ verdict, count }: { verdict: Verdict; count?: number }) {
  return (
    <Badge className={TONE_CLASS[VERDICT_TONE[verdict]]}>
      {verdict}
      {count !== undefined && <span className="tabular-nums">{count}건</span>}
    </Badge>
  )
}
