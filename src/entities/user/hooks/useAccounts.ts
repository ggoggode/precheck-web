import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { fetchAccounts, patchAccount, postAccount, putAccountPassword, type AccountDto } from '../api/accountApi'
import { normalizeEmployeeNo, toAccount, type AccountDraft } from '../model/account'
import type { Role } from '../model/user'
import { ME_QUERY_KEY } from './useCurrentUser'

const ACCOUNTS_QUERY_KEY = ['admin', 'accounts'] as const

/** 계정 목록 (관리자만). enabled가 false면 부르지 않는다 (담당자가 열었을 때 403을 내지 않게) */
export function useAccounts(enabled: boolean) {
  return useQuery({
    queryKey: ACCOUNTS_QUERY_KEY,
    queryFn: ({ signal }) => fetchAccounts(signal),
    select: (rows) => rows.map(toAccount),
    enabled,
  })
}

/** 서버가 돌려준 한 건을 받아 둔 목록에 바로 반영하고, 목록을 다시 받게 한다 */
function useApplyAccount() {
  const client = useQueryClient()
  return (row: AccountDto) => {
    client.setQueryData<AccountDto[]>(ACCOUNTS_QUERY_KEY, (prev) =>
      prev ? [...prev.filter((item) => item.id !== row.id), row].sort((a, b) => a.id.localeCompare(b.id)) : prev,
    )
    return client.invalidateQueries({ queryKey: ACCOUNTS_QUERY_KEY })
  }
}

export function useCreateAccount() {
  const apply = useApplyAccount()
  return useMutation({
    mutationFn: async (draft: AccountDraft) =>
      apply(
        await postAccount({
          employee_no: normalizeEmployeeNo(draft.employeeNo),
          name: draft.name.trim(),
          dept: draft.dept.trim(),
          role: draft.role,
          password: draft.password,
        }),
      ),
  })
}

export interface AccountChange {
  name?: string
  dept?: string
  role?: Role
  active?: boolean
}

/** 이름·부서·역할·사용 여부를 바꾼다. 내 계정을 바꿨으면 사이드바의 내 정보도 다시 받는다 */
export function useUpdateAccount(meId: string) {
  const client = useQueryClient()
  const apply = useApplyAccount()
  return useMutation({
    mutationFn: async ({ id, change }: { id: string; change: AccountChange }) => {
      await apply(await patchAccount(id, change))
      if (id === meId) await client.invalidateQueries({ queryKey: ME_QUERY_KEY })
    },
  })
}

export function useResetAccountPassword() {
  return useMutation({
    mutationFn: ({ id, password }: { id: string; password: string }) => putAccountPassword(id, password),
  })
}
