import type { CreateSuggestionBody, CreateSuggestionResponse } from '~/types/suggestion'

export const useSuggestion = () => {
  const { api } = useApi()

  const createSuggestion = async (body: CreateSuggestionBody) => {
    const response = await api<CreateSuggestionResponse>('/suggestions', {
      method: 'POST',
      body,
    })

    return response
  }

  return { createSuggestion }
}
