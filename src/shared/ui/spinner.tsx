import { LoaderCircle } from 'lucide-react'
import { cn } from 'cn'

/** 기다리는 중 표시. 옆에 무엇을 기다리는지 글로 함께 적는다 */
export function Spinner({ className }: { className?: string }) {
  return <LoaderCircle aria-hidden className={cn('size-4 animate-spin text-primary', className)} />
}
