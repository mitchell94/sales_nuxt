import { stripBusinessPrefix } from '~/composables/useBusinessRoutes'

type RouteAccessRule = {
  route: string
  permissions?: string[]
  profiles?: string[]
  allowAuthenticated?: boolean
}

const salesRouteAccessRules: RouteAccessRule[] = [
  { route: '/home', allowAuthenticated: true },
  { route: '/home/billing', permissions: ['charges.create', 'invoices.list', 'invoices.create'] },
  {
    route: '/home/cash-movements',
    permissions: ['cash-movements.list', 'cash-movements.create', 'cash-movements.invalidate'],
  },
  {
    route: '/home/inventory',
    permissions: [
      'inventory.items.list',
      'inventory.lots.list',
      'inventory.movements.list',
      'inventory.suppliers.list',
      'inventory.purchases.list',
    ],
  },
  {
    route: '/home/business',
    permissions: ['business-profile.show', 'business-billing.get-settings', 'invoice-series.list'],
  },
  { route: '/home/branches', permissions: ['branches.list'] },
  { route: '/home/subscription', profiles: ['administrator'] },
]

const findRouteAccessRule = (path: string) =>
  [...salesRouteAccessRules]
    .sort((a, b) => b.route.length - a.route.length)
    .find((rule) => path === rule.route || path.startsWith(`${rule.route}/`))

export const canAccessPath = (path: string, permissions: string[], profiles: string[] = []) => {
  const normalizedPath = stripBusinessPrefix(path)
  if (!normalizedPath.startsWith('/home')) return true

  const rule = findRouteAccessRule(normalizedPath)
  if (!rule) return false
  const hasRequiredProfile = rule.profiles?.some((profile) => profiles.includes(profile)) ?? false
  if (rule.profiles?.length && !hasRequiredProfile) return false
  if (rule.allowAuthenticated) return true
  if (!rule.permissions?.length) return hasRequiredProfile

  return rule.permissions.some((permission) => permissions.includes(permission))
}

export const canAccessModuleRoute = (
  route: string,
  permissions: string[],
  profiles: string[] = [],
) => canAccessPath(route, permissions, profiles)

export const getFirstAccessibleHomeRoute = (permissions: string[], profiles: string[] = []) =>
  salesRouteAccessRules.find((rule) => canAccessPath(rule.route, permissions, profiles))?.route ?? null
