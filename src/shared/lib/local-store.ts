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

export function createLocalStore<T>(key: string, fallback: T, isValid: (value: unknown) => value is T): LocalStore<T> {
  const read = (): T => {
    try {
      const raw = localStorage.getItem(key)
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

  const subscribe = (listener: () => void) => {
    listeners.add(listener)
    const onStorage = (event: StorageEvent) => {
      if (event.key !== key) return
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
        localStorage.setItem(key, JSON.stringify(value))
      } catch {
        // 저장하지 못해도 이 탭의 메모리 값은 유지한다
      }
      notify()
    },
    use: () => useSyncExternalStore(subscribe, () => value),
  }
}
