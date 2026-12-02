import { josa } from '@/shared/lib/josa'
import { Button } from './button'

/**
 * 불러오기 실패 안내. what에는 "점검 결과"처럼 무엇을 못 불러왔는지 적는다.
 * hint는 사용자가 알아야 할 것이 따로 있을 때만 적는다 (예: 지금 화면에 무엇이 보이는지). 서버 이름은 적지 않는다.
 */
export function LoadError({ what, hint, onRetry }: { what: string; hint?: string; onRetry: () => void }) {
  return (
    <div role="alert" className="flex items-center justify-between gap-4 rounded-lg border border-destructive/30 bg-destructive/5 p-4">
      <p className="text-sm">
        {josa(what, '을/를')} 불러오지 못했어요. {hint ?? '잠시 뒤 다시 시도해 주세요.'}
      </p>
      <Button variant="outline" size="sm" onClick={onRetry}>
        다시 시도
      </Button>
    </div>
  )
}
