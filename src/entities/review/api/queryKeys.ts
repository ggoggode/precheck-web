export const reviewKeys = {
  all: ['review'] as const,
  histories: () => [...reviewKeys.all, 'history'] as const,
  history: (limit: number) => [...reviewKeys.histories(), { limit }] as const,
  historyDetail: (id: number) => [...reviewKeys.histories(), 'detail', id] as const,
  session: (sessionId: string) => [...reviewKeys.histories(), 'session', sessionId] as const,
  issueStats: () => [...reviewKeys.all, 'issue-stats'] as const,
}
