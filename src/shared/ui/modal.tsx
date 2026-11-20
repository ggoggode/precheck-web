import type { ReactNode } from 'react'
import { cn } from 'cn'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from './dialog'

type ModalSize = 'sm' | 'md' | 'lg'

const SIZE_CLASS: Record<ModalSize, string> = {
  sm: 'sm:max-w-md',
  md: 'sm:max-w-xl',
  lg: 'sm:max-w-3xl',
}

interface ModalProps {
  open: boolean
  /** 닫기 버튼, 바깥 클릭, Esc로 닫힐 때 불린다 */
  onClose: () => void
  title: ReactNode
  /** 제목 아래 한 줄 설명 */
  description?: ReactNode
  size?: ModalSize
  /** 아래에 고정되는 영역 (버튼 등) */
  footer?: ReactNode
  children: ReactNode
}

/**
 * 공용 모달 틀. 제목은 위에, footer는 아래에 고정되고 본문만 스크롤된다.
 * 화면마다 Dialog를 직접 조립하지 않고 이 틀에 내용만 넣는다.
 */
export function Modal({ open, onClose, title, description, size = 'md', footer, children }: ModalProps) {
  return (
    <Dialog open={open} onOpenChange={(next) => !next && onClose()}>
      <DialogContent
        className={cn('flex max-h-[85vh] flex-col gap-0 p-0', SIZE_CLASS[size])}
        // 설명이 없을 때 접근성 경고가 나지 않게 한다
        {...(description ? {} : { 'aria-describedby': undefined })}
      >
        <DialogHeader className="shrink-0 border-b px-5 py-4 pr-12">
          <DialogTitle>{title}</DialogTitle>
          {description && <DialogDescription>{description}</DialogDescription>}
        </DialogHeader>
        <div className="min-h-0 flex-1 overflow-y-auto px-5 py-4">{children}</div>
        {footer && <div className="flex shrink-0 justify-end gap-2 border-t px-5 py-3">{footer}</div>}
      </DialogContent>
    </Dialog>
  )
}
