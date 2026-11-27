export function useAuthorization() {
  const authStore = useAuthStore()

  const can = (permission: string): boolean => {
    return authStore.permissions.includes(permission)
  }

  const canAll = (permissions: string[]): boolean => {
    return permissions.every((permission) => authStore.permissions.includes(permission))
  }

  const canAny = (permissions: string[]): boolean => {
    return permissions.some((permission) => authStore.permissions.includes(permission))
  }

  return { can, canAll, canAny }
}
