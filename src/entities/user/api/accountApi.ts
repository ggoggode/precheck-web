import { getJson, patchJson, postJson, putJson } from '@/shared/api/http'
import { env } from '@/shared/config/env'

// 계정 관리는 action의 /admin/users가 맡는다. 관리자만 부를 수 있다 (담당자는 403).

export interface AccountDto {
  id: string
  name: string
  dept: string
  role: string
  active: boolean
  created_at: string
}

export interface AccountCreateDto {
  employee_no: string
  name: string
  dept: string
  role: string
  password: string
}

/** 보낸 값만 바뀐다 */
export interface AccountUpdateDto {
  name?: string
  dept?: string
  role?: string
  active?: boolean
}

export function fetchAccounts(signal?: AbortSignal): Promise<AccountDto[]> {
  return getJson<AccountDto[]>(env.actionApiUrl, '/admin/users', undefined, signal)
}

export function postAccount(body: AccountCreateDto): Promise<AccountDto> {
  return postJson<AccountDto>(env.actionApiUrl, '/admin/users', body)
}

export function patchAccount(employeeNo: string, body: AccountUpdateDto): Promise<AccountDto> {
  return patchJson<AccountDto>(env.actionApiUrl, `/admin/users/${encodeURIComponent(employeeNo)}`, body)
}

export async function putAccountPassword(employeeNo: string, password: string): Promise<void> {
  await putJson<null>(env.actionApiUrl, `/admin/users/${encodeURIComponent(employeeNo)}/password`, { password })
}
