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
  const url = new URL(path, baseUrl)
  for (const [key, value] of Object.entries(query ?? {})) {
    if (value !== null && value !== undefined) url.searchParams.set(key, String(value))
  }
  return url.toString()
}

async function request<T>(url: string, init: RequestInit): Promise<T> {
  let response: Response
  try {
    response = await fetch(url, init)
  } catch {
    throw new ApiError(0, '서버에 연결하지 못했습니다.')
  }
  const body: unknown = await response.json().catch(() => null)
  if (!response.ok) {
    throw new ApiError(response.status, `요청이 실패했습니다 (${response.status}).`, body)
  }
  return body as T
}

export function getJson<T>(baseUrl: string, path: string, query?: Query, signal?: AbortSignal): Promise<T> {
  return request<T>(buildUrl(baseUrl, path, query), { method: 'GET', signal })
}

export function postJson<T>(baseUrl: string, path: string, payload: unknown, query?: Query, signal?: AbortSignal): Promise<T> {
  return request<T>(buildUrl(baseUrl, path, query), {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
    signal,
  })
}
