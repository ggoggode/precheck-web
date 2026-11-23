import { Button } from './button'

/** 불러오기 실패 안내. what에는 "점검 결과"처럼 무엇을 못 불러왔는지, hint에는 확인할 곳을 적는다 */
export function LoadError({ what, hint, onRetry }: { what: string; hint?: string; onRetry: () => void }) {
  return (
    <div role="alert" className="flex items-center justify-between gap-4 rounded-lg border border-destructive/30 bg-destructive/5 p-4">
      <p className="text-sm">
        {what}을(를) 불러오지 못했습니다.{hint && ` ${hint}`}
      </p>
      <Button variant="outline" size="sm" onClick={onRetry}>
        다시 시도
      </Button>
    </div>
  )
}
