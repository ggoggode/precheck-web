import type { Role } from './user'

/** 역할별로 할 수 있는 일 한 줄 */
export interface Permission {
  /** 일의 묶음 (검토 업무, 사내 현황, 법령, 계정) */
  area: string
  task: string
  // Record라서 역할이 추가되면 아래 표의 모든 줄에서 컴파일 에러가 난다
  allowed: Record<Role, boolean>
}

const BOTH = { admin: true, manager: true }
const ADMIN_ONLY = { admin: true, manager: false }

/**
 * 역할별 권한 범위. 화면이 메뉴와 버튼을 여닫는 기준이자 3번이 요청을 막는 기준과 같다
 * (수정·관리 요청은 3번이 관리자가 아니면 403으로 막는다).
 */
export const PERMISSIONS: Permission[] = [
  { area: '검토 업무', task: '새 검토요청, 추가 질문', allowed: BOTH },
  { area: '검토 업무', task: '검토함 처리 (검토 상태, 최종 판정, 메모, 회신문)', allowed: BOTH },
  { area: '검토 업무', task: '대시보드, 규정 업데이트 확인', allowed: BOTH },
  { area: '사내 현황', task: '수탁사·계약 조건·동의 현황 조회', allowed: BOTH },
  { area: '사내 현황', task: '수탁사·계약 조건·재수탁사 추가와 수정', allowed: ADMIN_ONLY },
  { area: '사내 현황', task: '변경 이력 조회', allowed: ADMIN_ONLY },
  { area: '법령', task: '법령 최신화 실행', allowed: ADMIN_ONLY },
  { area: '계정', task: '계정 추가, 역할 변경, 사용 중지, 비밀번호 초기화', allowed: ADMIN_ONLY },
]
