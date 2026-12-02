/** 서버가 200번대가 아닌 응답을 줬거나 서버에 닿지 못했을 때 */
export class ApiError extends Error {
  /** HTTP 상태 코드. 서버에 닿지 못했으면 0 */
  readonly status: number
  /** 서버가 준 오류 본문. 없으면 null */
  readonly body: unknown

  constructor(status: number, message: string, body: unknown = null) {
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.body = body
  }
}

type Query = Record<string, string | number | boolean | null | undefined>

function buildUrl(baseUrl: string, path: string, query?: Query): string {
  // baseUrl은 "/api/session"처럼 상대 경로일 수도, "http://localhost:8001"처럼 전체 주소일 수도 있다
  const url = new URL(`${baseUrl.replace(/\/$/, '')}${path}`, window.location.origin)
  for (const [key, value] of Object.entries(query ?? {})) {
    if (value !== null && value !== undefined) url.searchParams.set(key, String(value))
  }
  return url.toString()
}

function isProxyUnreachable(body: unknown): boolean {
  return typeof body === 'object' && body !== null && (body as { error?: { code?: unknown } }).error?.code === 'PROXY_UNREACHABLE'
}

/** 로그인이 끝났거나 없을 때(401) 알리는 이벤트. 로그인 화면으로 보내는 쪽이 듣는다 */
export const AUTH_EXPIRED_EVENT = 'auth:expired'

async function request<T>(url: string, init: RequestInit): Promise<T> {
  let response: Response
  try {
    // 로그인 쿠키를 함께 보낸다 (서버 주소를 따로 적어 다른 주소로 부를 때도)
    response = await fetch(url, { ...init, credentials: 'include' })
  } catch {
    throw new ApiError(0, '지금 연결이 원활하지 않아요.')
  }
  const body: unknown = await response.json().catch(() => null)
  if (isProxyUnreachable(body)) {
    throw new ApiError(0, '지금 연결이 원활하지 않아요.')
  }
  if (response.status === 401) {
    window.dispatchEvent(new Event(AUTH_EXPIRED_EVENT))
  }
  if (!response.ok) {
    throw new ApiError(response.status, `요청을 처리하지 못했어요 (${response.status}).`, body)
  }
  return body as T
}

export function getJson<T>(baseUrl: string, path: string, query?: Query, signal?: AbortSignal): Promise<T> {
  return request<T>(buildUrl(baseUrl, path, query), { method: 'GET', signal })
}

export function putJson<T>(baseUrl: string, path: string, payload: unknown, signal?: AbortSignal): Promise<T> {
  return request<T>(buildUrl(baseUrl, path), {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
    signal,
  })
}

export function patchJson<T>(baseUrl: string, path: string, payload: unknown, signal?: AbortSignal): Promise<T> {
  return request<T>(buildUrl(baseUrl, path), {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
    signal,
  })
}

/** 응답 본문을 쓰지 않는 DELETE */
export async function deleteResource(baseUrl: string, path: string): Promise<void> {
  await request<null>(buildUrl(baseUrl, path), { method: 'DELETE' })
}

/** 서버가 오류와 함께 준 안내 문장({"detail": "..."}). 없으면 null */
export function serverDetail(error: unknown): string | null {
  if (!(error instanceof ApiError)) return null
  const detail = (error.body as { detail?: unknown } | null)?.detail
  return typeof detail === 'string' && detail ? detail : null
}

export function postJson<T>(baseUrl: string, path: string, payload: unknown, query?: Query, signal?: AbortSignal): Promise<T> {
  return request<T>(buildUrl(baseUrl, path, query), {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
    signal,
  })
}

/** 본문 없이 보내고 응답 본문을 쓰지 않는 POST (로그아웃 등) */
export async function postNoContent(baseUrl: string, path: string): Promise<void> {
  let response: Response
  try {
    response = await fetch(buildUrl(baseUrl, path), { method: 'POST', credentials: 'include' })
  } catch {
    throw new ApiError(0, '지금 연결이 원활하지 않아요.')
  }
  if (!response.ok) throw new ApiError(response.status, `요청을 처리하지 못했어요 (${response.status}).`)
}

