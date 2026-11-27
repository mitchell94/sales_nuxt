import type { CreateChargeInput, CreatedCharge } from '~/types/charge'

export const useCharge = () => {
  const { api } = useApi()

  const createCharge = async (
    data: CreateChargeInput,
    options: { idempotencyKey?: string | null } = {},
  ) => api<{
    success: boolean
    charge: CreatedCharge
  }>('/charges', {
    method: 'POST',
    body: data,
    idempotencyKey: options.idempotencyKey,
  })

  return { createCharge }
}
