import { withResolvedBusinessSlug } from '~/composables/useBusinessRoutes'

export default defineNuxtRouteMiddleware(async (to) => {
  const authStore = useAuthStore()
  const { initializeSession } = useAuthSession()
  const getBusinessHomePath = (preferredSlug?: string | null) =>
    withResolvedBusinessSlug('/home', preferredSlug || String(to.params.slug || ''))

  if (authStore.isAuthenticated) {
    return navigateTo(getBusinessHomePath())
  }

  if (authStore.bootstrapAttempted && !authStore.token) {
    return
  }

  const hasSession = await initializeSession()

  if (hasSession) {
    return navigateTo(getBusinessHomePath(authStore.businessSlug))
  }
})
