import { useState, type FormEvent } from 'react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { login, setSignedIn } from '@/entities/user'
import { ApiError } from '@/shared/api/http'
import { Button } from '@/shared/ui/button'
import { Input } from '@/shared/ui/input'
import { Spinner } from '@/shared/ui/spinner'

function errorText(error: unknown): string {
  if (error instanceof ApiError && error.status === 401) return '사번 또는 비밀번호가 맞지 않아요. 다시 확인해 주세요.'
  if (error instanceof ApiError && error.status === 0) return '지금 연결이 원활하지 않아요. 잠시 뒤 다시 시도해 주세요.'
  return '로그인하지 못했어요. 잠시 뒤 다시 시도해 주세요.'
}

/** 사번·비밀번호 로그인. 성공하면 로그인 상태를 채운다 (화면 이동은 로그인 화면이 맡는다) */
export function LoginForm() {
  const queryClient = useQueryClient()
  const [employeeNo, setEmployeeNo] = useState('')
  const [password, setPassword] = useState('')
  const submit = useMutation({
    mutationFn: () => login(employeeNo.trim(), password),
    onSuccess: (user) => setSignedIn(queryClient, user),
  })

  function onSubmit(event: FormEvent) {
    event.preventDefault()
    if (!employeeNo.trim() || !password) return
    submit.mutate()
  }

  return (
    <form onSubmit={onSubmit} className="flex flex-col gap-4" noValidate>
      <div className="flex flex-col gap-1.5">
        <label htmlFor="login-employee-no" className="text-sm font-medium">
          사번
        </label>
        <Input
          id="login-employee-no"
          autoComplete="username"
          autoFocus
          value={employeeNo}
          onChange={(event) => setEmployeeNo(event.target.value)}
          placeholder="사번을 입력해 주세요"
          className="h-9"
        />
      </div>
      <div className="flex flex-col gap-1.5">
        <label htmlFor="login-password" className="text-sm font-medium">
          비밀번호
        </label>
        <Input
          id="login-password"
          type="password"
          autoComplete="current-password"
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          placeholder="비밀번호를 입력해 주세요"
          className="h-9"
        />
      </div>
      {submit.isError && (
        <p role="alert" className="text-sm text-destructive">
          {errorText(submit.error)}
        </p>
      )}
      <Button type="submit" size="lg" disabled={submit.isPending || !employeeNo.trim() || !password}>
        {submit.isPending && <Spinner className="text-primary-foreground" />}
        로그인
      </Button>
    </form>
  )
}
