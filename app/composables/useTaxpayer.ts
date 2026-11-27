import type { TaxpayerLookup } from '~/types/taxpayer'

export const useTaxpayer = () => {
  const { api } = useApi()

  const getTaxpayerByRuc = async (ruc: string) => {
    const response = await api<{ success: boolean; taxpayer: TaxpayerLookup }>(
      `/taxpayers/${encodeURIComponent(ruc)}`,
      {
        method: 'GET',
      },
    )

    return response.taxpayer
  }

  return { getTaxpayerByRuc }
}
