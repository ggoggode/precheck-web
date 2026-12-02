import { describe, expect, it } from 'vitest'
import { PERMISSIONS } from './permission'

describe('PERMISSIONS', () => {
  it('담당자가 할 수 있는 일은 관리자도 모두 할 수 있다', () => {
    expect(PERMISSIONS.filter((p) => p.allowed.manager && !p.allowed.admin)).toEqual([])
  })

  it('사내 현황 수정, 법령 최신화, 계정 관리는 관리자만 한다', () => {
    expect(PERMISSIONS.filter((p) => !p.allowed.manager).map((p) => p.area)).toEqual(['사내 현황', '사내 현황', '법령', '계정'])
  })
})
