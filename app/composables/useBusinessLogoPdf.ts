import type { BusinessProfile } from '~/types/business'

type BusinessLogoSource = Pick<BusinessProfile, 'id' | 'logo'>

type BusinessLogoAsset = {
  dataUrl: string
  format: 'PNG'
  width: number
  height: number
}

let businessLogoAsset: BusinessLogoAsset | null = null
let businessLogoRequest: Promise<BusinessLogoAsset | null> | null = null
let businessLogoKey: string | null = null
let businessLogoRequestKey: string | null = null

const blobToPdfImageAsset = async (blob: Blob): Promise<BusinessLogoAsset> => {
  const image = new Image()
  const objectUrl = URL.createObjectURL(blob)

  try {
    await new Promise<void>((resolve, reject) => {
      const handleLoad: GlobalEventHandlers['onload'] = () => {
        image.onload = null
        image.onerror = null
        resolve()
      }
      const handleError: OnErrorEventHandler = () => {
        image.onload = null
        image.onerror = null
        reject(new Error('BUSINESS_LOGO_LOAD_FAILED'))
      }

      image.onload = handleLoad
      image.onerror = handleError
      image.src = objectUrl
    })

    const width = image.naturalWidth || image.width || 1
    const height = image.naturalHeight || image.height || 1
    const canvas = document.createElement('canvas')
    canvas.width = width
    canvas.height = height

    const context = canvas.getContext('2d')
    if (!context) throw new Error('BUSINESS_LOGO_CANVAS_UNAVAILABLE')

    context.clearRect(0, 0, width, height)
    context.drawImage(image, 0, 0, width, height)

    return {
      dataUrl: canvas.toDataURL('image/png'),
      format: 'PNG',
      width,
      height,
    }
  } finally {
    URL.revokeObjectURL(objectUrl)
  }
}

export const useBusinessLogoPdf = () => {
  const config = useRuntimeConfig()

  const loadBusinessLogo = async (business: BusinessLogoSource | null) => {
    if (!business?.logo || !business.id) return null
    const nextLogoKey = `${business.id}:${business.logo}`

    if (businessLogoAsset && businessLogoKey === nextLogoKey) return businessLogoAsset

    if (!businessLogoRequest || businessLogoRequestKey !== nextLogoKey) {
      businessLogoRequestKey = nextLogoKey
      businessLogoRequest = (async () => {
        try {
          const logo = encodeURIComponent(business.logo || '')
          const logoUrl = new URL(
            `/files/businesses/business${business.id}/${logo}`,
            config.public.API_URL,
          ).toString()
          const response = await fetch(logoUrl)
          if (!response.ok) return null

          businessLogoAsset = await blobToPdfImageAsset(await response.blob())
          businessLogoKey = nextLogoKey
          return businessLogoAsset
        } catch {
          businessLogoAsset = null
          businessLogoKey = null
          return null
        } finally {
          businessLogoRequest = null
          businessLogoRequestKey = null
        }
      })()
    }

    return businessLogoRequest
  }

  return { loadBusinessLogo }
}
