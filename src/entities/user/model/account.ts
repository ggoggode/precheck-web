import { josa } from '@/shared/lib/josa'
import { parseServerDate } from '@/shared/lib/date'
import type { AccountDto } from '../api/accountApi'
import { isRole, type Role } from './user'

/** 관리자가 관리하는 계정 한 건 */
export interface Account {
  /** 사번 */
  id: string
  name: string
  dept: string
  role: Role
  /** false면 로그인할 수 없다 */
  active: boolean
  createdAt: Date
}

export function toAccount(dto: AccountDto): Account {
  return {
    id: dto.id,
    name: dto.name,
    dept: dto.dept,
    role: isRole(dto.role) ? dto.role : 'manager',
    active: dto.active,
    createdAt: parseServerDate(dto.created_at),
  }
}

// 아래 길이·형식은 action의 /admin/users 검증과 같다. 서버가 바꾸면 같이 바꾼다
const EMPLOYEE_NO = /^[A-Za-z0-9]{2,20}$/
const TEXT_MAX = 50
export const PASSWORD_MIN = 8
const PASSWORD_MAX = 200

export interface AccountDraft {
  employeeNo: string
  name: string
  dept: string
  role: Role
  password: string
}

export type AccountDraftErrors = Partial<Record<'employeeNo' | 'name' | 'dept' | 'password', string>>

/** 서버는 사번을 대문자로 저장한다 */
export function normalizeEmployeeNo(value: string): string {
  return value.trim().toUpperCase()
}

function textError(label: string, value: string): string | null {
  const text = value.trim()
  if (!text) return `${josa(label, '을/를')} 적어 주세요.`
  if (text.length > TEXT_MAX) return `${label}은(는) ${TEXT_MAX}자까지 적을 수 있어요.`
  return null
}

export function passwordError(password: string): string | null {
  if (password.length < PASSWORD_MIN) return `비밀번호는 ${PASSWORD_MIN}자 이상으로 정해 주세요.`
  if (password.length > PASSWORD_MAX) return `비밀번호는 ${PASSWORD_MAX}자까지 쓸 수 있어요.`
  return null
}

/** 새 계정 입력을 검사한다. 문제가 없으면 빈 객체 */
export function validateAccountDraft(draft: AccountDraft, existingIds: readonly string[]): AccountDraftErrors {
  const errors: AccountDraftErrors = {}
  const employeeNo = normalizeEmployeeNo(draft.employeeNo)
  if (!EMPLOYEE_NO.test(employeeNo)) errors.employeeNo = '사번은 영문과 숫자 2~20자로 적어 주세요.'
  else if (existingIds.some((id) => id.toUpperCase() === employeeNo)) errors.employeeNo = '이미 사용 중인 사번이에요.'
  const name = textError('이름', draft.name)
  if (name) errors.name = name
  const dept = textError('부서', draft.dept)
  if (dept) errors.dept = dept
  const password = passwordError(draft.password)
  if (password) errors.password = password
  return errors
}

/** 이름·부서만 고칠 때의 검사 */
export function validateAccountProfile(name: string, dept: string): Pick<AccountDraftErrors, 'name' | 'dept'> {
  const errors: Pick<AccountDraftErrors, 'name' | 'dept'> = {}
  const nameError = textError('이름', name)
  if (nameError) errors.name = nameError
  const deptError = textError('부서', dept)
  if (deptError) errors.dept = deptError
  return errors
}

export function countActiveAdmins(accounts: readonly Account[]): number {
  return accounts.filter((account) => account.role === 'admin' && account.active).length
}

/**
 * 역할이나 사용 여부를 이렇게 바꾸면 안 되는 이유. 바꿔도 되면 null.
 * 서버도 같은 규칙으로 막는다. 화면에서는 누르기 전에 이유를 보여주려고 미리 계산한다.
 * - 자기 계정은 사용 중지하거나 담당자로 바꿀 수 없다.
 * - 사용 중인 관리자가 한 명은 남아야 한다.
 */
export function accountChangeBlock(
  accounts: readonly Account[],
  target: Account,
  meId: string,
  next: { role: Role; active: boolean },
): string | null {
  const losesAdmin = !next.active || next.role !== 'admin'
  if (target.id === meId && losesAdmin) return '내 계정은 사용 중지하거나 담당자로 바꿀 수 없어요.'
  const isActiveAdmin = target.role === 'admin' && target.active
  if (isActiveAdmin && losesAdmin && countActiveAdmins(accounts) <= 1) return '사용 중인 관리자가 적어도 한 명은 있어야 해요.'
  return null
}
