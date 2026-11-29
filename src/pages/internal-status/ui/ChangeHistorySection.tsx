import { useInternalChanges, type ChangeAction } from '@/entities/internal-status'
import { formatDateTime } from '@/shared/lib/date'
import { Badge } from '@/shared/ui/badge'
import { LoadError } from '@/shared/ui/load-error'
import { SectionHeading } from '@/shared/ui/section-heading'
import { Skeleton } from '@/shared/ui/skeleton'

const ACTION_CLASS: Record<ChangeAction, string> = {
  추가: 'bg-emerald-100 text-emerald-800',
  수정: 'bg-amber-100 text-amber-900',
  삭제: 'bg-red-100 text-red-800',
}

const SHOWN = 30

/** 사내 현황을 누가 언제 어떻게 바꿨는지 (관리자만 본다) */
export function ChangeHistorySection() {
  const changes = useInternalChanges(true, SHOWN)

  return (
    <section aria-labelledby="changes-title" className="flex flex-col gap-3">
      <SectionHeading
        id="changes-title"
        title="변경 이력"
        count={changes.data && (changes.data.length === SHOWN ? `최근 ${SHOWN}건` : `${changes.data.length}건`)}
        hint={<p>수탁사와 재수탁사의 값을 누가 언제 바꿨는지입니다. 계약 조건이 바뀌면 판정이 달라지므로 지우지 않고 남깁니다. 관리자만 볼 수 있습니다.</p>}
      />
      {changes.isPending && <Skeleton className="h-32 w-full" />}
      {changes.isError && <LoadError what="변경 이력" hint="판정 서버(3번)가 켜져 있는지 확인해 주세요." onRetry={() => changes.refetch()} />}
      {changes.data && changes.data.length === 0 && <p className="rounded-lg border border-dashed p-4 text-sm text-muted-foreground">아직 바뀐 내용이 없습니다.</p>}
      {changes.data && changes.data.length > 0 && (
        <ol className="flex flex-col gap-2">
          {changes.data.map((change) => (
            <li key={change.id} className="flex flex-col gap-2 rounded-lg border p-3 text-sm">
              <div className="flex flex-wrap items-center gap-2">
                <Badge className={ACTION_CLASS[change.action]}>{change.action}</Badge>
                <span className="font-medium">{change.targetName}</span>
                <span className="text-muted-foreground">
                  {change.targetType}
                  {change.targetName !== change.vendorName && ` · ${change.vendorName}`}
                </span>
                <span className="ml-auto text-xs text-muted-foreground">
                  {change.actor} · {formatDateTime(change.at)}
                </span>
              </div>
              {change.items.length > 0 && (
                <ul className="flex flex-col gap-1">
                  {change.items.map((item) => (
                    <li key={item.field} className="flex flex-wrap gap-x-2">
                      <span className="text-muted-foreground">{item.field}</span>
                      {/* 추가는 새 값만, 삭제는 지워진 값만 보여준다 */}
                      {change.action !== '추가' && <span className={change.action === '삭제' ? undefined : 'text-muted-foreground line-through'}>{item.before ?? '없음'}</span>}
                      {change.action === '수정' && <span aria-hidden>→</span>}
                      {change.action !== '삭제' && <span className="font-medium">{item.after ?? '없음'}</span>}
                    </li>
                  ))}
                </ul>
              )}
            </li>
          ))}
        </ol>
      )}
    </section>
  )
}
