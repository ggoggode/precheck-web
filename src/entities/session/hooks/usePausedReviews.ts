import { pausedStore } from '../api/pausedStorage'
import { sortPaused, type PausedReview } from '../model/paused'

/** 이어서 할 검토. 최근에 손댄 것부터 */
export function usePausedReviews(): PausedReview[] {
  return sortPaused(Object.values(pausedStore.use()))
}
