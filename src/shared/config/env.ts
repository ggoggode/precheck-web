// 서버 주소. 기본은 같은 주소 아래의 /api/* 경로다.
// 개발에서는 vite.config.ts의 proxy가, 배포에서는 nginx가 각 서버로 넘긴다 (CORS 설정이 필요 없다).
export const env = {
  /** session: 질문, 되묻기 */
  sessionApiUrl: import.meta.env.VITE_SESSION_API_URL ?? '/api/session',
  /** action: 이력, 통계, 사내 현황 */
  actionApiUrl: import.meta.env.VITE_ACTION_API_URL ?? '/api/action',
  /** kb: 문서 목록, 근거 원문 */
  kbApiUrl: import.meta.env.VITE_KB_API_URL ?? '/api/kb',
  /**
   * 직원 화면(내 검토, 담당자 확인 요청)과 역할 전환을 켤지. 기본은 꺼짐: 담당자 혼자 쓴다.
   * 로그인과 요청을 저장할 서버 API가 생기면 켠다.
   */
  enableEmployeeRole: import.meta.env.VITE_ENABLE_EMPLOYEE_ROLE === 'true',
  /** session에 닿지 않으면 데모 응답으로 흐름을 보여줄지. "false"면 오류만 보여준다 */
  demoFallback: import.meta.env.VITE_DEMO_FALLBACK !== 'false',
} as const
