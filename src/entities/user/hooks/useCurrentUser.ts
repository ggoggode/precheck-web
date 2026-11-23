import { env } from '@/shared/config/env'
import { createLocalStore } from '@/shared/lib/local-store'
import { DEV_USERS, isRole, type Role, type User } from '../model/user'

// 로그인 전 임시: 고른 역할만 브라우저에 기억한다
const roleStore = createLocalStore<Role>('precheck.devRole', 'manager', isRole)

/** 역할을 바꿀 수 있는지. 직원 기능을 끈 동안은 담당자로 고정한다 */
export const canSwitchRole = env.enableEmployeeRole

export function useCurrentUser(): { user: User; isManager: boolean } {
  const stored = roleStore.use()
  const role: Role = canSwitchRole ? stored : 'manager'
  return { user: DEV_USERS[role], isManager: role === 'manager' }
}

/** 개발용 역할 전환 */
export function switchRole(role: Role) {
  roleStore.set(() => role)
}
