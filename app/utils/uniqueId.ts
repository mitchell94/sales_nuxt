export const createUniqueId = (): string => {
  const cryptoApi = globalThis.crypto

  if (typeof cryptoApi?.randomUUID === 'function') {
    return cryptoApi.randomUUID()
  }

  if (typeof cryptoApi?.getRandomValues === 'function') {
    const randomBytes = new Uint32Array(4)
    cryptoApi.getRandomValues(randomBytes)

    return Array.from(randomBytes, (value) => value.toString(36)).join('-')
  }

  return `${Date.now()}-${Math.random().toString(36).slice(2)}`
}
