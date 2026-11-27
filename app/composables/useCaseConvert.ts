export function useCaseConvert() {
  const isRecord = (input: unknown): input is Record<string, unknown> =>
    input !== null && typeof input === 'object' && !Array.isArray(input)

  const snakeToCamel = (str: string) => {
    if (str.startsWith('_')) return str
    return str.replace(/_([a-z])/g, (_, letter) => letter.toUpperCase())
  }

  const convertKeysToCamelCase = <T = unknown>(input: T): T =>
    Array.isArray(input)
      ? input.map((item) => convertKeysToCamelCase(item)) as T
      : isRecord(input)
        ? Object.fromEntries(
            Object.entries(input).map(([key, value]) => [
              snakeToCamel(key),
              convertKeysToCamelCase(value),
            ]),
          ) as T
        : input

  const camelToSnake = (str: string): string =>
    str.startsWith('_') ? str : str.replace(/([A-Z])/g, '_$1').toLowerCase()

  const convertKeysToSnakeCase = <T = unknown>(input: T): T =>
    Array.isArray(input)
      ? input.map((item) => convertKeysToSnakeCase(item)) as T
      : isRecord(input)
        ? Object.fromEntries(
            Object.entries(input).map(([key, value]) => [
              camelToSnake(key),
              convertKeysToSnakeCase(value),
            ]),
          ) as T
        : input

  return { convertKeysToCamelCase, convertKeysToSnakeCase }
}
