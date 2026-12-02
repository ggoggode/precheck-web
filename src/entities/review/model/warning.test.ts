import { describe, expect, it } from 'vitest'
import { evidenceIdLabel, toWarnings, toWarningText, withLawNames } from './warning'

describe('withLawNames', () => {
  it('1번 표기는 ":"로 조와 항을 나눠 읽는다', () => {
    expect(withLawNames('PIPA:15, PIPA:26:6, PIPA:28-8:1')).toBe('개인정보 보호법 제15조, 개인정보 보호법 제26조 제6항, 개인정보 보호법 제28조의8 제1항')
    expect(withLawNames('PIPA:17:1@v2023-09-15')).toBe('개인정보 보호법 제17조 제1항')
  })

  it('3번 표기는 마지막 숫자를 항으로 읽는다', () => {
    expect(withLawNames('ICNA-50-1, PIPA-26-3, PIPA-28-8-1')).toBe('정보통신망법 제50조 제1항, 개인정보 보호법 제26조 제3항, 개인정보 보호법 제28조의8 제1항')
  })

  it('시행령은 법 이름으로 잘리지 않고, 모르는 코드는 그대로 둔다', () => {
    expect(withLawNames('PIPA_DECREE:28')).toBe('개인정보 보호법 시행령 제28조')
    expect(withLawNames('GUIDE_UNIFIED@v2025-07, 담당자 검토')).toBe('GUIDE_UNIFIED@v2025-07, 담당자 검토')
  })
})

describe('toWarningText', () => {
  it('판례 이후 개정 경고는 판례 번호와 조문 이름으로 풀어 쓴다', () => {
    expect(toWarningText('[PREC:2016do13263:r16] 이 판례(2017-04-07) 이후 PIPA:15, PIPA:17 개정됨, 재확인 필요')).toBe(
      '판례 2016도13263(2017-04-07 선고) 이후 개정된 조문이 있어요: 개인정보 보호법 제15조, 개인정보 보호법 제17조. 지금 조문에도 맞는지 다시 확인해 주세요.',
    )
  })

  it('인용하지 않은 조문 안내에서 서버 번호를 빼고, "조치"는 화면에서 쓰는 말로 바꾼다', () => {
    expect(toWarningText('[위탁] 2번 근거 목록에 없어 인용하지 않은 조문: PIPA-26-2')).toBe('위탁 · 이번에 찾은 근거에 없어 인용하지 않은 조문: 개인정보 보호법 제26조 제2항')
    expect(toWarningText('[조치] 2번 근거 목록에 없어 인용하지 않은 조문: ICNA-50-1')).toBe('해야 할 일 · 이번에 찾은 근거에 없어 인용하지 않은 조문: 정보통신망법 제50조 제1항')
  })

  it('판정 기준이 없는 유형 안내를 풀어 쓴다', () => {
    expect(toWarningText("처리 유형 '수집 목적 내 이용'은(는) 사내 판정 룰이 없어 제외했다.")).toBe("'수집 목적 내 이용' 유형은 사내 판정 기준이 아직 없어 이번 판정에서 빠졌어요.")
  })

  it('모르는 문장은 코드만 풀어서 그대로 둔다', () => {
    expect(toWarningText('유효하지 않은 근거라 인용에서 제외: PIPA:17:1@v2023-09-15 (repealed)')).toBe('유효하지 않은 근거라 인용에서 제외: 개인정보 보호법 제17조 제1항 (repealed)')
    expect(toWarningText('[PIPA:26:6@v2023-09-15] 2027-03-01 시행 예정')).toBe('개인정보 보호법 제26조 제6항: 2027-03-01 시행 예정')
    expect(toWarningText('[GUIDE_UNIFIED:p12] 구판')).toBe('구판')
    expect(toWarningText('예시로 만든 판정이에요.')).toBe('예시로 만든 판정이에요.')
  })
})

describe('toWarnings', () => {
  it('바꾼 뒤 같아진 문장은 한 번만 남긴다', () => {
    expect(toWarnings(['[조치] 2번 근거 목록에 없어 인용하지 않은 조문: PIPA-18-1', '[조치] 2번 근거 목록에 없어 인용하지 않은 조문: PIPA-18-1', '폐지된 조문'])).toEqual([
      '해야 할 일 · 이번에 찾은 근거에 없어 인용하지 않은 조문: 개인정보 보호법 제18조 제1항',
      '폐지된 조문',
    ])
  })
})

describe('evidenceIdLabel', () => {
  it('법령과 판례 id는 읽는 이름으로, 모르는 id는 그대로 둔다', () => {
    expect(evidenceIdLabel('PIPA-26-6')).toBe('개인정보 보호법 제26조 제6항')
    expect(evidenceIdLabel('PIPA:26:1@v2023-09-15')).toBe('개인정보 보호법 제26조 제1항')
    expect(evidenceIdLabel('PREC:2016do13263:r16')).toBe('판례 2016도13263')
    expect(evidenceIdLabel('GUIDE_UNIFIED:p12@v2025-07')).toBe('GUIDE_UNIFIED:p12@v2025-07')
  })
})
