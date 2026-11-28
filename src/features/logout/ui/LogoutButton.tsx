import { useMutation, useQueryClient } from '@tanstack/react-query'
import { LogOut } from 'lucide-react'
import { logout, setSignedIn } from '@/entities/user'

/** 로그아웃. 서버 쿠키를 지우고 화면 자료를 비운다 (로그인 화면으로는 로그인 확인 쪽이 보낸다) */
export function LogoutButton() {
  const queryClient = useQueryClient()
  const out = useMutation({
    mutationFn: logout,
    // 서버에 닿지 못해도 이 브라우저에서는 로그아웃한다
    onSettled: () => setSignedIn(queryClient, null),
  })
  return (
    <button
      type="button"
      onClick={() => out.mutate()}
      disabled={out.isPending}
      aria-label="로그아웃"
      title="로그아웃"
      className="ml-auto flex size-7 shrink-0 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none disabled:opacity-50"
    >
      <LogOut className="size-4" aria-hidden />
    </button>
  )
}
