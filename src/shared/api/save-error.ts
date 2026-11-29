import { ApiError, serverDetail } from './http'

/** 저장이 실패했을 때 보여줄 문장. 서버가 이유를 알려줬으면(이미 있는 사번, 마지막 관리자 등) 그 문장을 쓴다 */
export function saveErrorText(error: unknown): string {
  const detail = serverDetail(error)
  if (detail) return detail
  if (error instanceof ApiError && error.status === 0) return '서버에 연결하지 못했습니다. 판정 서버가 켜져 있는지 확인해 주세요.'
  if (error instanceof ApiError && error.status === 403) return '관리자만 할 수 있는 작업입니다.'
  if (error instanceof ApiError && error.status === 404) return '대상을 찾을 수 없습니다. 목록을 새로 고쳐 주세요.'
  if (error instanceof ApiError && error.status === 422) return '입력한 값을 서버가 받지 않았습니다. 입력 내용을 확인해 주세요.'
  return '저장하지 못했습니다. 잠시 뒤 다시 시도해 주세요.'
}
