import { describe, expect, it } from 'vitest'
import { josa } from './josa'

describe('josa', () => {
  it('받침이 있으면 을·이, 없으면 를·가를 붙인다', () => {
    expect(josa('계정 목록', '을/를')).toBe('계정 목록을')
    expect(josa('로그인 정보', '을/를')).toBe('로그인 정보를')
    expect(josa('B고객센터', '이/가')).toBe('B고객센터가')
    expect(josa('G신규문자', '을/를')).toBe('G신규문자를')
    expect(josa('동의 현황', '이/가')).toBe('동의 현황이')
  })

  it('한글로 끝나지 않으면 둘 다 적는다', () => {
    expect(josa('ACME', '을/를')).toBe('ACME을(를)')
    expect(josa('', '이/가')).toBe('이(가)')
  })
})
