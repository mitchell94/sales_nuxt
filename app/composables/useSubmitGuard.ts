type SubmitGuardOptions = {
  idempotent?: boolean
}

type SubmitContext = {
  idempotencyKey: string | null
  keepIdempotencyKey: () => void
}

const createIdempotencyKey = () => {
  const cryptoApi = globalThis.crypto

  if (typeof cryptoApi?.getRandomValues === 'function') {
    const randomBytes = new Uint32Array(4)
    cryptoApi.getRandomValues(randomBytes)
    return Array.from(randomBytes, (value) => value.toString(36)).join('-')
  }

  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}-${Math.random().toString(36).slice(2)}`
}

export const useSubmitGuard = (options: SubmitGuardOptions = {}) => {
  const isSubmitting = ref(false)
  const currentIdempotencyKey = ref<string | null>(null)

  const submit = async <T>(
    callback: (context: SubmitContext) => Promise<T>,
  ): Promise<T | undefined> => {
    if (isSubmitting.value) return

    isSubmitting.value = true
    let shouldKeepIdempotencyKey = false

    if (options.idempotent) {
      currentIdempotencyKey.value ||= createIdempotencyKey()
    }

    try {
      const result = await callback({
        idempotencyKey: currentIdempotencyKey.value,
        keepIdempotencyKey: () => {
          shouldKeepIdempotencyKey = true
        },
      })

      if (!shouldKeepIdempotencyKey) {
        currentIdempotencyKey.value = null
      }

      return result
    } finally {
      isSubmitting.value = false
    }
  }

  const resetIdempotencyKey = () => {
    currentIdempotencyKey.value = null
  }

  return {
    submit,
    resetIdempotencyKey,
    get disabled() {
      return isSubmitting.value
    },
  }
}
