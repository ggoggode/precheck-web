import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createLocalStore, setLocalStoreScope } from './local-store'

const isRecord = (value: unknown): value is Record<string, string> => typeof value === 'object' && value !== null

// 테스트는 브라우저 밖에서 돌아 localStorage가 없다. 같은 모양의 저장소를 끼워 넣는다
beforeEach(() => {
  const data = new Map<string, string>()
  vi.stubGlobal('localStorage', {
    getItem: (key: string) => data.get(key) ?? null,
    setItem: (key: string, value: string) => void data.set(key, value),
    removeItem: (key: string) => void data.delete(key),
  })
})

afterEach(() => {
  setLocalStoreScope(null)
  vi.unstubAllGlobals()
})

describe('setLocalStoreScope', () => {
  it('계정마다 따로 저장하고, 계정을 바꾸면 그 계정의 값을 읽는다', () => {
    const store = createLocalStore('test.scope', {}, isRecord)
    setLocalStoreScope('KK1001')
    store.set(() => ({ memo: '김보안의 글' }))
    setLocalStoreScope('KK1002')
    expect(store.get()).toEqual({})
    store.set(() => ({ memo: '이영희의 글' }))
    setLocalStoreScope('KK1001')
    expect(store.get()).toEqual({ memo: '김보안의 글' })
  })

  it('계정별로 나누기 전의 기록은 처음 로그인한 사람에게 옮기고, 다음 사람에게는 보이지 않는다', () => {
    localStorage.setItem('test.legacy', JSON.stringify({ memo: '예전 글' }))
    const store = createLocalStore('test.legacy', {}, isRecord)
    setLocalStoreScope('KK1001')
    expect(store.get()).toEqual({ memo: '예전 글' })
    expect(localStorage.getItem('test.legacy')).toBeNull()
    setLocalStoreScope('KK1002')
    expect(store.get()).toEqual({})
  })
})
