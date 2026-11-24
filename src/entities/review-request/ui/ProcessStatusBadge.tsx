import { Badge } from '@/shared/ui/badge'
import type { ProcessStatus } from '../model/request'

const STATUS_CLASS: Record<ProcessStatus, string> = {
  '답변 대기': 'bg-secondary text-secondary-foreground',
  '검토 중': 'bg-sky-100 text-sky-900',
  '요청자 확인 중': 'bg-amber-100 text-amber-900',
  '답변 완료': 'bg-emerald-100 text-emerald-800',
}

/** 처리 상태 배지 */
export function ProcessStatusBadge({ status }: { status: ProcessStatus }) {
  return <Badge className={STATUS_CLASS[status]}>{status}</Badge>
}
