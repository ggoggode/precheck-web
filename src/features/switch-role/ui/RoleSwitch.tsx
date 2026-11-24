import { ROLE_LABEL, ROLES, switchRole, useCurrentUser } from '@/entities/user'

/** 개발용 역할 전환. 로그인이 붙으면 지운다 */
export function RoleSwitch() {
  const { user } = useCurrentUser()
  return (
    <label className="flex items-center gap-1.5 text-xs text-muted-foreground">
      역할
      <select
        aria-label="역할 전환 (개발용)"
        value={user.role}
        onChange={(event) => switchRole(ROLES.find((role) => role === event.target.value) ?? 'manager')}
        className="cursor-pointer rounded-md border bg-card px-1.5 py-0.5 text-xs text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
      >
        {ROLES.map((role) => (
          <option key={role} value={role}>
            {ROLE_LABEL[role]}
          </option>
        ))}
      </select>
    </label>
  )
}
