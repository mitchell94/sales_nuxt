const normalizeBusinessPath = (path: string) => {
  if (!path) return '/'
  return path.startsWith('/') ? path : `/${path}`
}

type BusinessSlugResolverInput = {
  preferredSlug?: string | null
  routeSlug?: string | null
  storedSlug?: string | null
}

export const stripBusinessPrefix = (path: string) => {
  const normalizedPath = normalizeBusinessPath(path)
  const match = normalizedPath.match(/^\/b\/[^/]+(\/.*)?$/)
  return match?.[1] || normalizedPath
}

export const extractBusinessSlug = (path: string) => {
  const normalizedPath = normalizeBusinessPath(path)
  const match = normalizedPath.match(/^\/b\/([^/]+)/)
  return match?.[1] || ''
}

export const resolveBusinessSlug = ({
  preferredSlug,
  routeSlug,
  storedSlug,
}: BusinessSlugResolverInput) => {
  const normalizedPreferred = preferredSlug?.trim()
  if (normalizedPreferred) return normalizedPreferred

  const normalizedRouteSlug = routeSlug?.trim()
  if (normalizedRouteSlug) return normalizedRouteSlug

  return storedSlug?.trim() || ''
}

export const withResolvedBusinessSlug = (path: string, slug?: string | null) => {
  const resolvedSlug = slug?.trim()
  const normalizedPath = stripBusinessPrefix(normalizeBusinessPath(path))

  if (!resolvedSlug) {
    return normalizedPath
  }

  return `/b/${resolvedSlug}${normalizedPath === '/' ? '' : normalizedPath}`
}

export const useBusinessRoutes = () => {
  const route = useRoute()
  const authStore = useAuthStore()

  const getBusinessSlug = (preferredSlug?: string | null) => {
    return resolveBusinessSlug({
      preferredSlug,
      routeSlug: String(route.params.slug || ''),
      storedSlug: authStore.businessSlug,
    })
  }

  const withBusinessSlug = (path: string, preferredSlug?: string | null) => {
    return withResolvedBusinessSlug(path, getBusinessSlug(preferredSlug))
  }

  const getBusinessLoginPath = (preferredSlug?: string | null) => {
    return withBusinessSlug('/login', preferredSlug)
  }

  const getBusinessHomePath = (preferredSlug?: string | null) => {
    return withBusinessSlug('/home', preferredSlug)
  }

  return {
    extractBusinessSlug,
    getBusinessHomePath,
    getBusinessLoginPath,
    getBusinessSlug,
    stripBusinessPrefix,
    withBusinessSlug,
  }
}
