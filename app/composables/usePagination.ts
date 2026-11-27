export const usePagination = () => {
  const page = ref(1)
  const limit = ref(10)

  const nextPage = (pagination: { totalPages: number } | null | undefined) => {
    if (pagination && page.value < pagination.totalPages) {
      page.value++
    }
  }

  const prevPage = () => {
    if (page.value > 1) {
      page.value--
    }
  }

  const changeLimit = (newLimit: number) => {
    limit.value = newLimit
    page.value = 1
  }

  const getPaginationFallback = (total: number) => {
    if (total <= 0) return null

    return {
      total,
      page: 1,
      limit: limit.value,
      totalPages: 1,
    }
  }

  return {
    page,
    limit,
    nextPage,
    prevPage,
    changeLimit,
    getPaginationFallback,
  }
}
