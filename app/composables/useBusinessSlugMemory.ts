const LAST_BUSINESS_SLUG_STORAGE_KEY = 'sales:last-business-slug'

const normalizeRememberedSlug = (value: string) => value.trim().toLowerCase()

export const useBusinessSlugMemory = () => {
  const readLastBusinessSlug = () => {
    if (!import.meta.client) {
      return ''
    }

    const storedValue = window.localStorage.getItem(LAST_BUSINESS_SLUG_STORAGE_KEY) || ''
    return normalizeRememberedSlug(storedValue)
  }

  const saveLastBusinessSlug = (value: string) => {
    if (!import.meta.client) {
      return ''
    }

    const normalizedValue = normalizeRememberedSlug(value)

    if (!normalizedValue) {
      window.localStorage.removeItem(LAST_BUSINESS_SLUG_STORAGE_KEY)
      return ''
    }

    window.localStorage.setItem(LAST_BUSINESS_SLUG_STORAGE_KEY, normalizedValue)
    return normalizedValue
  }

  const clearLastBusinessSlug = () => {
    if (!import.meta.client) {
      return
    }

    window.localStorage.removeItem(LAST_BUSINESS_SLUG_STORAGE_KEY)
  }

  return {
    clearLastBusinessSlug,
    readLastBusinessSlug,
    saveLastBusinessSlug,
  }
}
