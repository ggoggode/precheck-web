export const reviewRequestKeys = {
  all: ['review-request'] as const,
  /** 3번에 저장된 처리 기록 전체 */
  records: () => [...reviewRequestKeys.all, 'records'] as const,
}
