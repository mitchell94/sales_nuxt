type DownloadRequestOptions = {
  url: string
  method?: 'GET' | 'POST' | 'PATCH' | 'DELETE'
  body?: Record<string, unknown>
  filename?: string
  openInNewTab?: boolean
}

const parseErrorMessage = async (response: Response) => {
  const fallbackMessage = `No se pudo descargar el archivo (${response.status})`
  const contentType = response.headers.get('content-type') || ''

  try {
    if (contentType.includes('application/json')) {
      const data = await response.json()
      return String(data?.message || fallbackMessage)
    }

    const text = await response.text()
    return text || fallbackMessage
  } catch {
    return fallbackMessage
  }
}

const getResponseFilename = (response: Response) => {
  const disposition = response.headers.get('content-disposition') || ''
  const utf8Match = disposition.match(/filename\*=UTF-8''([^;]+)/i)
  const simpleMatch = disposition.match(/filename="?([^";]+)"?/i)
  const encodedName = utf8Match?.[1] || simpleMatch?.[1]

  if (!encodedName) return undefined

  try {
    return decodeURIComponent(encodedName)
  } catch {
    return encodedName
  }
}

const triggerBrowserDownload = ({
  url,
  filename,
  openInNewTab,
}: {
  url: string
  filename?: string
  openInNewTab?: boolean
}) => {
  const link = document.createElement('a')
  link.href = url

  if (filename) {
    link.download = filename
  }

  if (openInNewTab) {
    link.target = '_blank'
    link.rel = 'noopener'
  }

  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)
}

export function useFileDownload() {
  const { apiResponse } = useApi()

  const downloadFromApi = async ({
    url,
    method = 'POST',
    body,
    filename,
    openInNewTab = false,
  }: DownloadRequestOptions) => {
    const response = await apiResponse(url, {
      method,
      headers: {
        'Content-Type': 'application/json',
      },
      body: body ? JSON.stringify(body) : undefined,
    })

    if (!response.ok) {
      throw new Error(await parseErrorMessage(response))
    }

    const blob = await response.blob()
    const blobUrl = URL.createObjectURL(blob)

    triggerBrowserDownload({
      url: blobUrl,
      filename: filename || getResponseFilename(response),
      openInNewTab,
    })

    setTimeout(() => {
      URL.revokeObjectURL(blobUrl)
    }, 10000)
  }

  return { downloadFromApi }
}
