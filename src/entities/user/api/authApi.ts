import { ApiError, getJson, postJson, postNoContent } from '@/shared/api/http'
import { env } from '@/shared/config/env'
import { isRole, type User } from '../model/user'

// 로그인은 action이 맡는다. 성공하면 httpOnly 쿠키가 생기고, session·action이 그 쿠키로 사람을 확인한다.

interface UserDto {
  id: string
  name: string
  dept: string
  role: string
}

function toUser(dto: UserDto): User {
  return { id: dto.id, name: dto.name, dept: dto.dept, role: isRole(dto.role) ? dto.role : 'manager' }
}

export async function login(employeeNo: string, password: string): Promise<User> {
  return toUser(await postJson<UserDto>(env.actionApiUrl, '/auth/login', { employee_no: employeeNo, password }))
}

export function logout(): Promise<void> {
  return postNoContent(env.actionApiUrl, '/auth/logout')
}

/** 로그인 확인을 기다리는 최대 시간. 넘으면 오류로 보고 다시 시도하게 한다 */
const ME_TIMEOUT_MS = 10_000

/** 로그인한 사용자. 로그인 전이거나 끝났으면 null */
export async function fetchMe(): Promise<User | null> {
  const timeout = AbortSignal.timeout(ME_TIMEOUT_MS)
  try {
    return toUser(await getJson<UserDto>(env.actionApiUrl, '/auth/me', undefined, timeout))
  } catch (error) {
    if (timeout.aborted) throw new ApiError(0, '로그인 확인이 오래 걸려 멈췄습니다.')
    if (error instanceof ApiError && error.status === 401) return null
    // 서버에 닿지 못하면 로그인을 건너뛰지 않고 오류로 보여준다 (다시 시도할 수 있다)
    throw error
  }
}
