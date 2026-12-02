import { describe, expect, it } from 'vitest'
import { accountChangeBlock, countActiveAdmins, normalizeEmployeeNo, passwordError, toAccount, validateAccountDraft, validateAccountProfile, type Account, type AccountDraft } from './account'
import { ROLES, type Role } from './user'

function account(id: string, role: Role, active = true): Account {
  return { id, name: id, dept: '팀', role, active, createdAt: new Date('2026-11-01T00:00:00Z') }
}

const DRAFT: AccountDraft = { employeeNo: 'KK2001', name: '박신입', dept: '개인정보보호팀', role: 'manager', password: 'password1!' }

describe('toAccount', () => {
  it('서버 응답을 화면용으로 바꾼다', () => {
    const result = toAccount({ id: 'KK0001', name: '최관리', dept: '정보시스템팀', role: 'admin', active: true, created_at: '2026-11-28T01:02:03' })
    expect(result).toMatchObject({ id: 'KK0001', name: '최관리', dept: '정보시스템팀', role: 'admin', active: true })
    expect(Number.isNaN(result.createdAt.getTime())).toBe(false)
  })

  it('모르는 역할은 권한이 낮은 담당자로 본다', () => {
    expect(toAccount({ id: 'X1', name: 'a', dept: 'b', role: 'owner', active: true, created_at: '2026-11-28T00:00:00' }).role).toBe('manager')
  })
})

describe('validateAccountDraft', () => {
  it('문제가 없으면 빈 객체', () => {
    expect(validateAccountDraft(DRAFT, ['KK0001'])).toEqual({})
  })

  it.each(['', 'K', 'KK-01', 'KK 01', '사번01', 'A'.repeat(21)])('사번 형식이 틀리면 막는다: "%s"', (employeeNo) => {
    expect(validateAccountDraft({ ...DRAFT, employeeNo }, [])).toHaveProperty('employeeNo')
  })

  it.each(['KK', 'kk2001', ' KK2001 ', 'A'.repeat(20)])('영문·숫자 2~20자는 받는다: "%s"', (employeeNo) => {
    expect(validateAccountDraft({ ...DRAFT, employeeNo }, [])).not.toHaveProperty('employeeNo')
  })

  it('이미 있는 사번은 대소문자·공백과 무관하게 막는다', () => {
    for (const employeeNo of ['KK0001', 'kk0001', ' Kk0001 ']) {
      expect(validateAccountDraft({ ...DRAFT, employeeNo }, ['KK0001']).employeeNo).toBe('이미 사용 중인 사번이에요.')
    }
  })

  it('이름·부서는 비었거나 50자를 넘으면 막는다', () => {
    for (const value of ['', '   ', '가'.repeat(51)]) {
      expect(validateAccountDraft({ ...DRAFT, name: value }, [])).toHaveProperty('name')
      expect(validateAccountDraft({ ...DRAFT, dept: value }, [])).toHaveProperty('dept')
    }
    expect(validateAccountDraft({ ...DRAFT, name: '가'.repeat(50), dept: '나'.repeat(50) }, [])).toEqual({})
  })

  it('여러 칸이 틀리면 모두 알려준다', () => {
    expect(Object.keys(validateAccountDraft({ employeeNo: '', name: '', dept: '', role: 'manager', password: '' }, [])).sort()).toEqual(['dept', 'employeeNo', 'name', 'password'])
  })
})

describe('passwordError', () => {
  it('8자 이상 200자 이하만 받는다', () => {
    expect(passwordError('')).not.toBeNull()
    expect(passwordError('a'.repeat(7))).not.toBeNull()
    expect(passwordError('a'.repeat(8))).toBeNull()
    expect(passwordError('a'.repeat(200))).toBeNull()
    expect(passwordError('a'.repeat(201))).not.toBeNull()
  })
})

describe('validateAccountProfile', () => {
  it('이름과 부서만 검사한다', () => {
    expect(validateAccountProfile('김보안', '개인정보보호팀')).toEqual({})
    expect(Object.keys(validateAccountProfile(' ', '')).sort()).toEqual(['dept', 'name'])
  })
})

describe('normalizeEmployeeNo', () => {
  it('앞뒤 공백을 떼고 대문자로 바꾼다', () => {
    expect(normalizeEmployeeNo(' kk1001 ')).toBe('KK1001')
  })
})

describe('accountChangeBlock', () => {
  // 서버(action /admin/users PATCH)의 규칙을 그대로 적은 것. 화면 계산이 이것과 모든 조합에서 같아야 한다
  function serverBlocks(accounts: Account[], target: Account, meId: string, next: { role: Role; active: boolean }): boolean {
    const losesAdmin = !next.active || next.role !== 'admin'
    if (target.id === meId && losesAdmin) return true
    return target.role === 'admin' && target.active && losesAdmin && countActiveAdmins(accounts) <= 1
  }

  it('대상의 역할·사용 여부 × 바꿀 값 × 본인 여부 × 다른 관리자 유무의 모든 조합에서 서버 규칙과 같다', () => {
    let count = 0
    for (const role of ROLES)
      for (const active of [true, false])
        for (const nextRole of ROLES)
          for (const nextActive of [true, false])
            for (const isMe of [true, false])
              for (const others of [[], [account('A2', 'admin')], [account('A2', 'admin', false)], [account('M2', 'manager')]]) {
                const target = account('T1', role, active)
                const accounts = [target, ...others]
                const meId = isMe ? target.id : 'SOMEONE'
                const next = { role: nextRole, active: nextActive }
                expect(accountChangeBlock(accounts, target, meId, next) !== null, JSON.stringify({ role, active, next, isMe, others: others.map((o) => `${o.role}/${o.active}`) })).toBe(
                  serverBlocks(accounts, target, meId, next),
                )
                count += 1
              }
    expect(count).toBe(2 * 2 * 2 * 2 * 2 * 4)
  })

  it('자기 계정은 다른 관리자가 있어도 사용 중지하거나 담당자로 바꿀 수 없다', () => {
    const me = account('A1', 'admin')
    const accounts = [me, account('A2', 'admin')]
    expect(accountChangeBlock(accounts, me, 'A1', { role: 'admin', active: false })).toContain('내 계정')
    expect(accountChangeBlock(accounts, me, 'A1', { role: 'manager', active: true })).toContain('내 계정')
    expect(accountChangeBlock(accounts, me, 'A1', { role: 'admin', active: true })).toBeNull()
  })

  it('마지막 관리자는 사용 중지하거나 담당자로 바꿀 수 없고, 다른 관리자가 있으면 된다', () => {
    const last = account('A1', 'admin')
    expect(accountChangeBlock([last, account('M1', 'manager')], last, 'M1', { role: 'manager', active: true })).toContain('한 명은 있어야')
    expect(accountChangeBlock([last, account('A2', 'admin', false)], last, 'M1', { role: 'admin', active: false })).toContain('한 명은 있어야')
    expect(accountChangeBlock([last, account('A2', 'admin')], last, 'M1', { role: 'manager', active: true })).toBeNull()
  })

  it('담당자는 자유롭게 바꿀 수 있다', () => {
    const manager = account('M1', 'manager')
    const accounts = [account('A1', 'admin'), manager]
    for (const role of ROLES) for (const active of [true, false]) expect(accountChangeBlock(accounts, manager, 'A1', { role, active })).toBeNull()
  })
})
