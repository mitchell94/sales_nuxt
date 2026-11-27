export const useRequestFeedback = () => {
  const getRequestErrorMessage = (caughtError: unknown, fallbackMessage: string) => {
    const normalizedError = caughtError as {
      data?: { message?: string }
      response?: { _data?: { message?: string } }
      message?: string
    }

    return (
      normalizedError?.data?.message ||
      normalizedError?.response?._data?.message ||
      normalizedError?.message ||
      fallbackMessage
    )
  }

  return {
    getRequestErrorMessage,
  }
}
