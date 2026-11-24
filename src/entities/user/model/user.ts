/** 화면에서 할 수 있는 일이 달라지는 역할. 담당자는 검토함 처리, 메모, 대시보드를 본다 */
export const ROLES = ['manager', 'employee'] as const
export type Role = (typeof ROLES)[number]

export function isRole(value: unknown): value is Role {
  return typeof value === 'string' && (ROLES as readonly string[]).includes(value)
}

export interface User {
  id: string
  name: string
  dept: string
  role: Role
}

// Record라서 역할이 추가되면 여기서 컴파일 에러가 난다
export const ROLE_LABEL: Record<Role, string> = {
  manager: '담당자',
  employee: '직원',
}

/**
 * 로그인이 붙기 전까지 쓰는 개발용 계정. 사이드바에서 역할을 바꿔 본다.
 * 로그인이 생기면 useCurrentUser가 이 표 대신 서버에서 받은 사용자를 돌려주게 바꾼다.
 */
export const DEV_USERS: Record<Role, User> = {
  manager: { id: 'u-manager', name: '개인정보 담당자', dept: '정보보호팀', role: 'manager' },
  employee: { id: 'u-employee', name: '홍길동', dept: '마케팅팀', role: 'employee' },
}
