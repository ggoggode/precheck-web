import { LoginForm } from '@/features/login'

/** 로그인 화면. 사이드바 없이 가운데에 로그인 폼만 둔다 */
export function LoginPage() {
  return (
    <div className="flex min-h-svh items-center justify-center bg-background px-4 text-foreground">
      <div className="flex w-full max-w-sm flex-col gap-6 rounded-xl border bg-card p-8 shadow-sm">
        <div className="flex flex-col items-center gap-2 text-center">
          <p className="text-2xl font-bold tracking-tight text-primary">꼬꼬마켓</p>
          <h1 className="text-base font-medium text-muted-foreground">개인정보 처리 검토 Assistant</h1>
        </div>
        <LoginForm />
      </div>
    </div>
  )
}
