import { ShieldCheck } from 'lucide-react'
import { LoginForm } from '@/features/login'

/** 로그인 화면. 사이드바 없이 가운데에 로그인 폼만 둔다 */
export function LoginPage() {
  return (
    <div className="flex min-h-svh items-center justify-center bg-background px-4 text-foreground">
      <div className="flex w-full max-w-sm flex-col gap-6 rounded-xl border bg-card p-8 shadow-sm">
        <div className="flex flex-col items-center gap-2 text-center">
          <span className="flex size-10 items-center justify-center rounded-xl bg-primary text-primary-foreground">
            <ShieldCheck className="size-5" aria-hidden />
          </span>
          <p className="text-sm font-semibold text-muted-foreground">꼬꼬마켓</p>
          <h1 className="text-xl font-semibold tracking-tight">개인정보 처리 검토 Assistant</h1>
        </div>
        <LoginForm />
      </div>
    </div>
  )
}
