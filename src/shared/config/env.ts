// 서버 주소. .env에 값이 없으면 로컬 개발 주소를 쓴다 (.env.example 참고)
export const env = {
  /** 2번 세션 서버: 질문, 되묻기 */
  sessionApiUrl: import.meta.env.VITE_SESSION_API_URL ?? 'http://localhost:8001',
  /** 3번 판정 서버: 이력, 통계, 사내 현황 */
  actionApiUrl: import.meta.env.VITE_ACTION_API_URL ?? 'http://localhost:8002',
} as const
