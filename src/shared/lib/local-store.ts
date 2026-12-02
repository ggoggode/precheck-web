import { useSyncExternalStore } from 'react'

/**
 * 브라우저 localStorage에 값 하나를 두고, 바뀌면 구독한 컴포넌트를 다시 그리게 한다.
 * 다른 탭에서 바꿔도 따라 바뀐다. 저장소를 못 쓰는 환경(시크릿 모드 등)이면 메모리에만 둔다.
 * 서버 API가 아직 없는 데이터를 잠시 맡길 때 쓴다.
 */
export interface LocalStore<T> {
  get: () => T
  set: (update: (prev: T) => T) => void
  /** React에서 값을 읽는다. 값이 바뀌면 다시 그린다 */
  use: () => T
}

// 지금 로그인한 사람. 정해지면 저장 이름 뒤에 붙여, 같은 브라우저를 쓰는 다른 계정의 기록과 섞이지 않게 한다
let scope: string | null = null
const rescopers = new Set<() => void>()

function scopedKey(key: string): string {
  return scope === null ? key : `${key}:${scope}`
}

/**
 * 저장소를 쓰는 사람을 정한다 (로그인한 사번, 로그인 전이면 null). 로그인 확인 직후 화면을 그리기 전에 부른다.
 * 계정별로 나누기 전에 남긴 기록은 그 뒤 처음 로그인한 사람의 것으로 옮긴다.
 */
export function setLocalStoreScope(next: string | null): void {
  if (scope === next) return
  scope = next
  rescopers.forEach((rescope) => rescope())
}

function adoptLegacy(key: string): void {
  if (scope === null) return
  try {
    const legacy = localStorage.getItem(key)
    if (legacy === null) return
    if (localStorage.getItem(scopedKey(key)) === null) localStorage.setItem(scopedKey(key), legacy)
    localStorage.removeItem(key)
  } catch {
    // 옮기지 못하면 빈 상태로 시작한다
  }
}

export function createLocalStore<T>(key: string, fallback: T, isValid: (value: unknown) => value is T): LocalStore<T> {
  const read = (): T => {
    try {
      const raw = localStorage.getItem(scopedKey(key))
      if (raw === null) return fallback
      const parsed: unknown = JSON.parse(raw)
      return isValid(parsed) ? parsed : fallback
    } catch {
      return fallback
    }
  }

  let value: T = typeof localStorage === 'undefined' ? fallback : read()
  const listeners = new Set<() => void>()
  const notify = () => listeners.forEach((listener) => listener())

  rescopers.add(() => {
    if (typeof localStorage === 'undefined') return
    adoptLegacy(key)
    value = read()
    // 그리는 도중에 불릴 수 있어, 이미 보고 있는 화면에는 그리기가 끝난 뒤에 알린다
    queueMicrotask(notify)
  })

  const subscribe = (listener: () => void) => {
    listeners.add(listener)
    const onStorage = (event: StorageEvent) => {
      if (event.key !== scopedKey(key)) return
      value = read()
      notify()
    }
    window.addEventListener('storage', onStorage)
    return () => {
      listeners.delete(listener)
      window.removeEventListener('storage', onStorage)
    }
  }

  return {
    get: () => value,
    set: (update) => {
      value = update(value)
      try {
        localStorage.setItem(scopedKey(key), JSON.stringify(value))
      } catch {
        // 저장하지 못해도 이 탭의 메모리 값은 유지한다
      }
      notify()
    },
    use: () => useSyncExternalStore(subscribe, () => value),
  }
}
