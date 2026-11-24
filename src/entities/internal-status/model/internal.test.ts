import { describe, expect, it } from 'vitest'
import { toConsentChannel, toVendor } from './internal'

describe('toVendor', () => {
  const dto = {
    name: 'A고객센터',
    service: '고객센터',
    status: '등록',
    storage_location: '국내',
    re_entrustment: '허용',
    overseas_transfer_allowed: true,
    ai_training_allowed: false,
    subcontractors: ['알파AI'],
  }

  it('계약 조건을 허용/불가로 바꾼다', () => {
    const vendor = toVendor(dto)
    expect([vendor.overseasTransfer, vendor.aiTraining]).toEqual(['allowed', 'denied'])
    expect(vendor.subcontractors).toEqual(['알파AI'])
  })

  it('계약이 없어 값이 비면 모름으로 둔다', () => {
    const vendor = toVendor({ ...dto, re_entrustment: null, overseas_transfer_allowed: null, ai_training_allowed: null })
    expect([vendor.reEntrustment, vendor.overseasTransfer, vendor.aiTraining]).toEqual([null, 'unknown', 'unknown'])
  })
})

describe('toConsentChannel', () => {
  it('수집 경로별 동의 현황을 옮긴다', () => {
    expect(
      toConsentChannel({
        collection_channel: '회원가입',
        consented: true,
        marketing_channels: ['문자'],
        third_party_purposes: [],
        customer_count: 120000,
        consented_since: '2024-01-01',
      }),
    ).toEqual({ channel: '회원가입', consented: true, marketingChannels: ['문자'], thirdPartyPurposes: [], customerCount: 120000, since: '2024-01-01' })
  })
})
