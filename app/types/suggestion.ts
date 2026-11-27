export type SuggestionCategory = 'suggestion' | 'problem' | 'other'

export type CreateSuggestionBody = {
  category: SuggestionCategory
  message: string
  sourceModule: string
  allowContact: boolean
  contactEmail?: string | null
}

export type CreateSuggestionResponse = {
  success: boolean
  id: string
  status: string
  registeredAt: string | null
}
