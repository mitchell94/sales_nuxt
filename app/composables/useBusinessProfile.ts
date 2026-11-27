import type { BusinessHours, BusinessProfile, BusinessProfileUpdateInput } from '~/types/business'

export const useBusinessProfile = () => {
  const { api } = useApi()

  const getBusinessProfile = async () =>
    await api<{ success: boolean; business: BusinessProfile }>('/business-profile', { method: 'GET' })

  const updateBusinessProfile = async (body: BusinessProfileUpdateInput) =>
    await api<{ success: boolean; business: BusinessProfile }>('/business-profile', {
      method: 'PATCH',
      body,
    })

  const updateBusinessLogo = async (logo: File) => {
    const formData = new FormData()
    formData.append('logo', logo)
    return await api<{ success: boolean; business: BusinessProfile }>('/business-profile/logo', {
      method: 'POST',
      body: formData,
    })
  }

  const getBusinessHours = async () => {
    const response = await getBusinessProfile()
    return { success: response.success, officeHours: response.business.officeHours as BusinessHours[] }
  }

  return { getBusinessProfile, updateBusinessProfile, updateBusinessLogo, getBusinessHours }
}
