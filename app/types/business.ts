export type BusinessProfile = {
  id: string
  ruc: string
  businessName: string
  address: string
  logo: string | null
  brandColor: string
  phone: string
  whatsapp: string
  email: string
  officeHours: { startTime: string; endTime: string }[]
}

export type BusinessHours = { startTime: string; endTime: string }

export type BusinessProfileUpdateInput = Omit<BusinessProfile, 'id' | 'ruc' | 'logo'>
