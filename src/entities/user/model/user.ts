/**
 * 역할. 관리자는 시스템을 관리하고(계정 관리) 검토 화면도 모두 쓴다.
 * 담당자(개인정보보호팀)는 검토함 처리, 메모, 대시보드, 사내 현황을 쓴다.
 */
export const ROLES = ['admin', 'manager'] as const
export type Role = (typeof ROLES)[number]

export function isRole(value: unknown): value is Role {
  return typeof value === 'string' && (ROLES as readonly string[]).includes(value)
}

export interface User {
  /** 사번 */
  id: string
  name: string
  dept: string
  role: Role
}

// Record라서 역할이 추가되면 여기서 컴파일 에러가 난다
export const ROLE_LABEL: Record<Role, string> = {
  admin: '관리자',
  manager: '담당자',
}
