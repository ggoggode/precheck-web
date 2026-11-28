import { describe, expect, it } from 'vitest'
import { safeRedirect } from './redirect'

describe('safeRedirect', () => {
  it('같은 사이트 경로는 그대로', () => {
    expect(safeRedirect('/history/sess_1')).toBe('/history/sess_1')
    expect(safeRedirect('/?resume=sess_1')).toBe('/?resume=sess_1')
  })

  it('밖으로 나가는 주소와 빈 값은 첫 화면', () => {
    for (const value of ['https://evil.example', '//evil.example', '/\\evil.example', '', undefined, null]) {
      expect(safeRedirect(value)).toBe('/')
    }
  })

  it('로그인 화면으로는 돌아가지 않는다', () => {
    expect(safeRedirect('/login')).toBe('/')
    expect(safeRedirect('/login?redirect=/history')).toBe('/')
    expect(safeRedirect('/loginhelp')).toBe('/loginhelp')
  })
})
