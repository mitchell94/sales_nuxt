import type { CashSessionSummary } from '~/types/cash'

export const useCashStore = defineStore('cash', () => {
  const currentSession = ref<CashSessionSummary | null>(null)
  const history = ref<CashSessionSummary[]>([])

  const setCurrentSession = (data: CashSessionSummary | null) => {
    currentSession.value = data
  }

  const clearCurrentSession = () => {
    currentSession.value = null
  }

  const setHistory = (data: CashSessionSummary[]) => {
    history.value = data
  }

  const clearHistory = () => {
    history.value = []
  }

  return {
    currentSession,
    history,
    setCurrentSession,
    clearCurrentSession,
    setHistory,
    clearHistory,
  }
})