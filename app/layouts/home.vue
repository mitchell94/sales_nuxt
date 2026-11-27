<script setup lang="ts">
// imports
import ChangePassword from '~/components/home/ChangePassword.vue'
import SuggestionForm from '~/components/home/SuggestionForm.vue'
import SubscriptionWarningModal from '~/components/home/SubscriptionWarningModal.vue'
import { canAccessModuleRoute } from '~/utils/routeAccess'
import { todayPlainDate } from '~/utils/temporal'

// composables
const config = useRuntimeConfig()

useHead({
  link: [
    {
      rel: 'stylesheet',
      href: `${config.app.baseURL}line-awesome-1.3.0/1.3.0/css/line-awesome.min.css`,
    },
  ],
})

const router = useRouter()
const route = useRoute()
const { logoutSession } = useAuthSession()
const { getBusinessLoginPath, stripBusinessPrefix, withBusinessSlug } = useBusinessRoutes()

// stores
const authStore = useAuthStore()

const modules = [
  {
    name: 'Inicio',
    route: '/home',
    icon: 'las la-tachometer-alt la-fw',
    resource: 'dashboard',
  },
  {
    name: 'Ventas',
    route: '/home/billing',
    icon: 'las la-shopping-cart la-fw',
    resource: 'billing',
  },
  {
    name: 'Caja',
    route: '/home/cash-movements',
    icon: 'las la-cash-register la-fw',
    resource: 'cash',
  },
  {
    name: 'Inventario',
    route: '/home/inventory',
    icon: 'las la-boxes la-fw',
    resource: 'inventory',
  },
  {
    name: 'Negocio',
    route: '/home/business',
    icon: 'las la-store la-fw',
    resource: 'business',
  },
  {
    name: 'Sucursales',
    route: '/home/branches',
    icon: 'las la-code-branch la-fw',
    resource: 'branches',
  },
]

// data
const menuIsClosed = ref(false)
const isChangePasswordOpen = ref(false)
const isSuggestionFormOpen = ref(false)

// functions
const openChangePassword = () => {
  isChangePasswordOpen.value = true
}

const closeChangePassword = () => {
  isChangePasswordOpen.value = false
}

const canAccessModule = (route: string) => {
  return canAccessModuleRoute(
    route,
    authStore.permissions,
    authStore.profiles.map((profile) => profile.profile),
  )
}

const logout = async () => {
  await logoutSession()
  await router.push(getBusinessLoginPath())
}

const closeMenuOnMobile = () => {
  if (typeof window === 'undefined') return
  if (window.innerWidth < 768) {
    menuIsClosed.value = true
  }
}

const closeUserMenu = (event: MouseEvent) => {
  const userMenu = (event.currentTarget as HTMLElement).closest('details')
  userMenu?.removeAttribute('open')
}

const isModuleSelected = (moduleRoute: string) => {
  const normalizedPath = stripBusinessPrefix(route.path)

  if (moduleRoute === '/home') {
    return normalizedPath === '/home'
  }

  return normalizedPath === moduleRoute || normalizedPath.startsWith(`${moduleRoute}/`)
}

// computed
const visibleModules = computed(() => {
  return modules.filter((mod) => canAccessModule(mod.route))
})

const menuSections = computed(() => {
  const groups = [
    {
      label: 'Principal',
      resources: ['dashboard'],
    },
    {
      label: 'Operación',
      resources: ['billing', 'cash', 'inventory', 'branches'],
    },
    {
      label: 'Cuenta',
      resources: ['business'],
    },
  ]

  return groups
    .map((group) => ({
      label: group.label,
      modules: visibleModules.value.filter((mod) => group.resources.includes(mod.resource)),
    }))
    .filter((group) => group.modules.length > 0)
})

const currentModuleLabel = computed(() => {
  const currentModule = visibleModules.value.find((mod) => isModuleSelected(mod.route))
  if (currentModule) return currentModule.name
  if (stripBusinessPrefix(route.path).startsWith('/home/subscription')) return 'Suscripción'
  return 'Sistema de ventas'
})

const showSubscriptionBanner = computed(() => authStore.subscriptionAccess.state !== 'active')

const subscriptionBannerClass = computed(() =>
  authStore.subscriptionAccess.state === 'expired'
    ? 'subscription-banner subscription-banner-expired'
    : 'subscription-banner subscription-banner-expiring',
)

const subscriptionBannerMessage = computed(() => {
  if (authStore.subscriptionAccess.warningMessage) {
    return authStore.subscriptionAccess.warningMessage
  }

  if (authStore.subscriptionAccess.state === 'expired') {
    return 'Tu licencia está vencida. El acceso a los módulos está temporalmente restringido.'
  }

  return 'Tu licencia está próxima a vencer.'
})

const subscriptionBannerCta = computed(() => {
  if (stripBusinessPrefix(route.path).startsWith('/home/subscription')) {
    return null
  }

  return authStore.profiles.some((profile) => profile.profile === 'administrator')
    ? 'Ver suscripción'
    : null
})

const openSubscriptionModule = async () => {
  authStore.setSubscriptionWarningShown(true)
  await navigateTo(withBusinessSlug('/home/subscription'))
}

const resolveModuleRoute = (moduleRoute: string) => {
  return withBusinessSlug(moduleRoute)
}

const userInitial = computed(() => {
  const firstName = authStore.person.firstName?.trim()
  return firstName ? firstName.charAt(0).toUpperCase() : 'U'
})

const year = computed(() => todayPlainDate().year)

// lifecycle
onMounted(async () => {
  const winWidth = window.innerWidth
  if (winWidth < 768) {
    menuIsClosed.value = true
  }
})
</script>
<template>
  <div class="layout" :class="{ 'sidebar-collapsed': menuIsClosed }">
    <header class="header">
      <div class="header-leading">
        <button
          class="menu-toggle"
          type="button"
          :title="menuIsClosed ? 'Abrir menú' : 'Cerrar menú'"
          :aria-label="menuIsClosed ? 'Abrir menú' : 'Cerrar menú'"
          :aria-expanded="!menuIsClosed"
          aria-controls="home-primary-navigation"
          @click="menuIsClosed = !menuIsClosed"
        >
          <span :class="menuIsClosed ? 'las la-bars' : 'las la-angle-left'" aria-hidden="true"></span>
        </button>
        <div class="header-context" aria-live="polite">
          <span class="header-context-label">Sistema de ventas</span>
          <span class="header-context-title">{{ currentModuleLabel }}</span>
        </div>
      </div>

      <div class="header-actions">
        <button
          class="btn btn-sm btn-out-primary-cd header-action-button"
          type="button"
          @click="isSuggestionFormOpen = true"
        >
          <span class="las la-comment-dots" aria-hidden="true"></span>
          <span>Sugerencia</span>
        </button>

        <details class="user-item">
          <summary class="user-info" :aria-label="`Menú de usuario: ${authStore.person.firstName}`">
            <span class="user-avatar" aria-hidden="true">{{ userInitial }}</span>
            <span class="user-firstname">{{ authStore.person.firstName }}</span>
            <span class="user-chevron las la-angle-down" aria-hidden="true"></span>
          </summary>
          <ul class="user-menu-list">
            <li>
              <button type="button" @click="closeUserMenu($event); openChangePassword()">
                <span class="las la-key" aria-hidden="true"></span>
                Cambiar contraseña
              </button>
            </li>
            <li>
              <button type="button" @click="closeUserMenu($event); logout()">
                <span class="las la-sign-out-alt" aria-hidden="true"></span>
                Salir
              </button>
            </li>
          </ul>
        </details>
      </div>
    </header>

    <aside class="sidebar" aria-label="Navegación lateral" @click="closeMenuOnMobile">
      <div class="sidebar-panel" @click.stop>
        <div class="logo-container">
          <span class="sales-brand" :class="{ 'sales-brand-collapsed': menuIsClosed }" aria-label="Sistema de ventas">
            <i class="las la-store" aria-hidden="true"></i>
            <span v-if="!menuIsClosed">Ventas</span>
          </span>
        </div>

        <nav id="home-primary-navigation" class="menu-container" aria-label="Principal">
          <div class="menu-section" v-for="section in menuSections" :key="section.label">
            <p class="menu-section-label">{{ section.label }}</p>
            <ul class="menu-list">
              <li v-for="mod in section.modules" :key="mod.resource">
                <NuxtLink
                  class="menu-item"
                  :class="{ 'menu-item-selected': isModuleSelected(mod.route) }"
                  :to="resolveModuleRoute(mod.route)"
                  :aria-current="isModuleSelected(mod.route) ? 'page' : undefined"
                  :title="menuIsClosed ? mod.name : undefined"
                  @click="closeMenuOnMobile"
                >
                  <span class="item-icon" :class="[mod.icon]" aria-hidden="true"></span>
                  <span class="item-name">{{ mod.name }}</span>
                </NuxtLink>
              </li>
            </ul>
          </div>

        </nav>

        <div class="sidebar-footer" v-if="!menuIsClosed">
          <span class="sidebar-footer-mark las la-shield-alt" aria-hidden="true"></span>
          <span>Acceso seguro a tu negocio</span>
        </div>
      </div>
    </aside>

    <main class="main">
      <div class="index-section" v-if="showSubscriptionBanner">
        <section class="subscription-banner-section">
          <div class="container-fluid">
            <div :class="subscriptionBannerClass">
              <div class="subscription-banner-copy">
                <div class="subscription-banner-title">
                  {{ authStore.subscriptionAccess.warningTitle || 'Estado de suscripción' }}
                </div>
                <p class="mb-0">
                  {{ subscriptionBannerMessage }}
                </p>
              </div>
              <div class="subscription-banner-actions">
                <span
                  v-if="authStore.subscriptionAccess.daysUntilDue !== null"
                  class="subscription-banner-chip"
                >
                  {{
                    authStore.subscriptionAccess.state === 'expired' ? 'Venció hace' : 'Vence en'
                  }}
                  {{ Math.abs(authStore.subscriptionAccess.daysUntilDue) }} día<span
                    v-if="Math.abs(authStore.subscriptionAccess.daysUntilDue) !== 1"
                    >s</span
                  >
                </span>
                <button
                  v-if="subscriptionBannerCta"
                  type="button"
                  class="btn btn-sm btn-primary-cd"
                  @click="openSubscriptionModule"
                >
                  {{ subscriptionBannerCta }}
                </button>
              </div>
            </div>
          </div>
        </section>
      </div>
      <slot></slot>
    </main>

    <footer class="footer">
      <div class="copyright">
        <div class="footer-content container-fluid">
          <span class="footer-product">Sistema de ventas</span>
          <span class="footer-separator" aria-hidden="true"></span>
          <span>Codex Technology · Tarapoto {{ year }}</span>
          <span class="footer-caption">Sistema de ventas</span>
        </div>
      </div>
    </footer>
    <ChangePassword :is-open="isChangePasswordOpen" @close="closeChangePassword" />
    <SuggestionForm :is-open="isSuggestionFormOpen" @close="isSuggestionFormOpen = false" />
    <SubscriptionWarningModal />
  </div>
</template>

<style scoped>
.layout {
  --home-sidebar-width: 16.5rem;
  --home-sidebar-collapsed-width: 5rem;
  --home-header-height: 4.5rem;
  display: flex;
  min-height: 100vh;
  flex-direction: column;
  background: var(--color-background);
}

.header {
  position: fixed;
  z-index: 1040;
  top: 0;
  display: flex;
  align-items: center;
  justify-content: space-between;
  width: 100%;
  height: var(--home-header-height);
  padding-inline: 1.1rem;
  border-bottom: 1px solid var(--layout-header-border);
  background: color-mix(in srgb, var(--layout-header-bg) 94%, transparent);
  box-shadow: var(--surface-shadow-soft);
  backdrop-filter: blur(16px);
}

.header-leading,
.header-actions {
  display: flex;
  align-items: center;
}

.header-leading {
  min-width: 0;
  gap: 0.9rem;
}

.header-actions {
  flex: 0 0 auto;
  gap: 0.7rem;
}

.header-context {
  display: grid;
  min-width: 0;
  gap: 0.05rem;
}

.header-context-label {
  color: var(--color-text-muted);
  font-size: 0.68rem;
  font-weight: 700;
  letter-spacing: 0.08em;
  line-height: 1.15;
  text-transform: uppercase;
}

.header-context-title {
  overflow: hidden;
  color: var(--color-text-strong);
  font-size: 0.96rem;
  font-weight: 700;
  line-height: 1.3;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.menu-toggle {
  all: unset;
  box-sizing: border-box;
  display: inline-flex;
  flex: 0 0 auto;
  align-items: center;
  justify-content: center;
  width: 2.55rem;
  height: 2.55rem;
  border: 1px solid var(--color-border);
  border-radius: 0.8rem;
  background: var(--color-surface);
  color: var(--color-text-muted);
  cursor: pointer;
  transition: border-color 0.18s ease, background-color 0.18s ease, color 0.18s ease, transform 0.18s ease;
}

.menu-toggle:hover {
  transform: translateY(-1px);
  border-color: var(--color-brand-border);
  background: var(--color-brand-soft);
  color: var(--color-primary);
}

.menu-toggle span {
  font-size: 1.25rem;
}

.header-action-button {
  min-width: 7.6rem;
  min-height: 2.55rem;
  justify-content: center;
  gap: 0.45rem;
  border-radius: 0.8rem;
}

.header-action-button .las {
  font-size: 1.05rem;
}

.user-item {
  position: relative;
  flex: 0 0 auto;
}

.user-info {
  display: flex;
  min-height: 2.65rem;
  align-items: center;
  gap: 0.6rem;
  padding: 0.25rem 0.65rem 0.25rem 0.3rem;
  border: 1px solid var(--layout-user-chip-border);
  border-radius: 999px;
  background: var(--layout-user-chip-bg);
  box-shadow: var(--surface-shadow-soft);
  color: var(--layout-user-chip-text);
  cursor: pointer;
  list-style: none;
  transition: border-color 0.18s ease, box-shadow 0.18s ease, transform 0.18s ease;
}

.user-info::-webkit-details-marker {
  display: none;
}

.user-info:hover,
.user-item[open] > .user-info {
  transform: translateY(-1px);
  border-color: var(--color-brand-border);
  box-shadow: var(--surface-shadow);
}

.user-avatar {
  display: inline-flex;
  width: 2rem;
  height: 2rem;
  flex: 0 0 2rem;
  align-items: center;
  justify-content: center;
  border-radius: 50%;
  background: var(--layout-user-avatar-bg);
  color: var(--color-on-brand);
  font-size: 0.9rem;
  font-weight: 800;
  letter-spacing: 0.03em;
}

.user-firstname {
  max-width: 9rem;
  overflow: hidden;
  color: var(--layout-user-chip-text);
  font-size: 0.86rem;
  font-weight: 700;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.user-chevron {
  color: var(--color-text-muted);
  font-size: 0.78rem;
  transition: transform 0.18s ease;
}

.user-item[open] .user-chevron {
  transform: rotate(180deg);
}

.user-menu-list {
  position: absolute;
  z-index: 1050;
  top: calc(100% + 0.65rem);
  right: 0;
  display: none;
  min-width: 14rem;
  margin: 0;
  padding: 0.4rem;
  border: 1px solid var(--layout-user-menu-border);
  border-radius: 0.9rem;
  background: var(--layout-user-menu-bg);
  box-shadow: var(--surface-shadow);
  list-style: none;
}

.user-item[open] .user-menu-list {
  display: grid;
  gap: 0.2rem;
}

.user-menu-list button {
  display: flex;
  width: 100%;
  align-items: center;
  gap: 0.7rem;
  padding: 0.7rem 0.75rem;
  border: 0;
  border-radius: 0.6rem;
  background: transparent;
  color: var(--layout-user-menu-text);
  font: inherit;
  font-size: 0.86rem;
  font-weight: 600;
  text-align: left;
  cursor: pointer;
}

.user-menu-list button:hover,
.user-menu-list button:focus-visible {
  background: var(--layout-user-menu-hover-bg);
  color: var(--color-primary);
  outline: none;
}

.user-menu-list .las {
  width: 1.1rem;
  color: var(--color-text-muted);
  font-size: 1rem;
  text-align: center;
}

.subscription-banner {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  flex-direction: column;
  gap: 1rem;
  margin-top: 0;
  padding: 1rem 1.1rem;
  border: 1px solid transparent;
  border-radius: 1rem;
}

.subscription-banner-section {
  padding-top: 0.75rem;
}

.subscription-banner-expiring {
  border-color: var(--color-warning-border);
  background: var(--color-warning-soft);
  color: var(--color-warning-hover);
}

.subscription-banner-expired {
  border-color: var(--color-error-border);
  background: var(--color-error-soft);
  color: var(--color-error-hover);
}

.subscription-banner-copy {
  min-width: 0;
}

.subscription-banner-title {
  margin-bottom: 0.2rem;
  font-size: 0.95rem;
  font-weight: 700;
}

.subscription-banner-actions {
  display: flex;
  align-items: center;
  gap: 0.75rem;
  flex-wrap: wrap;
}

.subscription-banner-chip {
  display: inline-flex;
  align-items: center;
  border: 1px solid currentColor;
  border-radius: 999px;
  padding: 0.35rem 0.7rem;
  background: color-mix(in srgb, var(--color-surface) 72%, transparent);
  font-size: 0.82rem;
  font-weight: 700;
}

.sidebar {
  position: fixed;
  z-index: 1045;
  inset: 0;
  display: flex;
  width: 100%;
  height: 100vh;
  height: 100dvh;
  background: var(--layout-sidebar-overlay);
  transform: translateX(0);
  transition: transform 0.28s ease;
}

.sidebar-collapsed .sidebar {
  transform: translateX(-100%);
}

.sidebar-panel {
  display: flex;
  width: min(19rem, 86vw);
  height: 100%;
  flex-direction: column;
  overflow: hidden;
  border-right: 1px solid var(--layout-sidebar-border);
  background: var(--layout-sidebar-bg);
  box-shadow: var(--layout-sidebar-shadow);
}

.logo-container {
  display: flex;
  min-height: var(--home-header-height);
  flex: 0 0 auto;
  align-items: center;
  justify-content: center;
  padding-inline: 0.75rem;
  border-bottom: 1px solid var(--layout-sidebar-border);
  background: var(--layout-sidebar-bg-strong);
}

.sales-brand {
  display: inline-flex;
  align-items: center;
  gap: 0.55rem;
  color: var(--color-primary, #6d36c5);
  font-size: 1.15rem;
  font-weight: 750;
}

.sales-brand i {
  font-size: 1.7rem;
}

.sales-brand-collapsed i {
  font-size: 1.9rem;
}

.menu-container {
  display: flex;
  min-height: 0;
  flex: 1 1 auto;
  flex-direction: column;
  gap: 1.15rem;
  overflow-y: auto;
  overscroll-behavior: contain;
  padding: 1.2rem 0.8rem 0.85rem;
  scrollbar-width: thin;
  scrollbar-color: var(--color-border-strong) transparent;
}

.menu-section-label {
  margin: 0 0 0.45rem;
  padding: 0 0.7rem;
  color: var(--color-text-muted);
  font-size: 0.66rem;
  font-weight: 800;
  letter-spacing: 0.09em;
  line-height: 1.2;
  text-transform: uppercase;
}

.menu-list {
  display: grid;
  gap: 0.25rem;
  margin: 0;
  padding: 0;
  list-style: none;
}

.menu-section-support {
  margin-top: auto;
  padding-top: 0.95rem;
  border-top: 1px solid var(--layout-sidebar-border);
}

.menu-item {
  position: relative;
  display: flex;
  min-height: 2.8rem;
  align-items: center;
  gap: 0.75rem;
  padding: 0.3rem 0.65rem;
  border: 1px solid transparent;
  border-radius: 0.85rem;
  color: var(--layout-menu-text);
  text-decoration: none;
  transition: background-color 0.18s ease, border-color 0.18s ease, transform 0.18s ease, box-shadow 0.18s ease;
}

.item-icon {
  display: inline-flex;
  width: 2.15rem;
  height: 2.15rem;
  flex: 0 0 2.15rem;
  align-items: center;
  justify-content: center;
  border: 1px solid transparent;
  border-radius: 0.72rem;
  background: transparent;
  color: var(--layout-menu-icon);
  font-size: 1.25rem;
  transition: background-color 0.18s ease, border-color 0.18s ease, color 0.18s ease, transform 0.18s ease;
}

.item-name {
  min-width: 0;
  overflow: hidden;
  color: var(--layout-menu-text);
  font-size: 0.86rem;
  font-weight: 600;
  letter-spacing: -0.01em;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.menu-item:hover {
  transform: translateX(2px);
  border-color: color-mix(in srgb, var(--color-primary) 12%, transparent);
  background: var(--layout-menu-hover-bg);
}

.menu-item:hover .item-icon {
  transform: scale(1.04);
  border-color: transparent;
  background: transparent;
  color: var(--layout-menu-hover-icon);
}

.menu-item:hover .item-name {
  color: var(--layout-menu-hover-text);
}

.menu-item-selected,
.router-link-exact-active {
  border-color: color-mix(in srgb, var(--color-primary) 44%, transparent);
  background: var(--gradient-primary);
  box-shadow: 0 5px 14px color-mix(in srgb, var(--color-primary) 18%, transparent);
}

.menu-item-selected .item-name,
.router-link-exact-active .item-name {
  color: var(--color-on-primary);
  font-weight: 700;
}

.menu-item-selected > .item-icon,
.router-link-exact-active > .item-icon {
  border-color: transparent;
  background: transparent;
  color: var(--color-on-primary);
}

.menu-item-selected:hover,
.router-link-exact-active:hover {
  transform: none;
  border-color: color-mix(in srgb, var(--color-primary) 44%, transparent);
  background: var(--gradient-primary-hover);
  box-shadow: 0 7px 18px color-mix(in srgb, var(--color-primary) 22%, transparent);
}

.menu-item-selected:hover .item-icon,
.router-link-exact-active:hover .item-icon {
  transform: none;
  border-color: transparent;
  color: var(--color-on-primary);
}

.menu-item-selected:hover .item-name,
.router-link-exact-active:hover .item-name {
  color: var(--color-on-primary);
}

.menu-item:focus-visible,
.menu-toggle:focus-visible,
.user-info:focus-visible {
  outline: 3px solid var(--color-focus-ring);
  outline-offset: 2px;
}

.sidebar-footer {
  display: flex;
  min-height: 3.2rem;
  flex: 0 0 auto;
  align-items: center;
  gap: 0.55rem;
  padding: 0 1.25rem;
  border-top: 1px solid var(--layout-sidebar-border);
  color: var(--color-text-muted);
  font-size: 0.72rem;
  font-weight: 600;
}

.sidebar-footer-mark {
  color: var(--color-primary);
  font-size: 0.95rem;
}

.main {
  position: relative;
  display: flex;
  min-width: 0;
  flex: 1 0 auto;
  flex-direction: column;
  padding-top: var(--home-header-height);
  background: var(--home-main-bg);
}

.footer {
  position: relative;
  flex: 0 0 auto;
  border-top: 1px solid var(--color-border);
  background: var(--layout-footer-bg);
}

.copyright {
  background: transparent;
}

.footer-content {
  display: flex;
  min-height: 3.2rem;
  align-items: center;
  gap: 0.65rem;
  padding-inline: 1.1rem;
  color: var(--layout-footer-text);
  font-size: 0.74rem;
  font-weight: 500;
}

.footer-product {
  color: var(--color-text-strong);
  font-weight: 700;
}

.footer-separator {
  width: 0.25rem;
  height: 0.25rem;
  flex: 0 0 0.25rem;
  border-radius: 50%;
  background: var(--color-primary);
}

.footer-caption {
  margin-left: auto;
  color: var(--color-text-muted);
}

@media (min-width: 576px) {
  .header {
    padding-inline: 1.35rem;
  }

  .subscription-banner {
    align-items: center;
  }
}

@media (max-width: 480px) {
  .header {
    padding-inline: 0.7rem;
  }

  .header-leading {
    gap: 0.55rem;
  }

  .header-context-label,
  .user-firstname,
  .user-chevron,
  .footer-caption {
    display: none;
  }

  .header-context-title {
    max-width: 8rem;
    font-size: 0.88rem;
  }

  .header-actions {
    gap: 0.45rem;
  }

  .header-action-button {
    width: 2.55rem;
    min-width: 2.55rem;
    padding-inline: 0;
  }

  .header-action-button > span:last-child {
    display: none;
  }

  .user-info {
    padding-right: 0.25rem;
  }

  .footer-content {
    justify-content: center;
    min-height: 2.85rem;
    padding-inline: 0.5rem;
    font-size: 0.68rem;
  }
}

@media (min-width: 768px) {
  .sidebar {
    z-index: 1030;
    inset: 0 auto 0 0;
    width: var(--home-sidebar-width);
    height: 100vh;
    height: 100dvh;
    border-right: 1px solid var(--layout-sidebar-border);
    background: var(--layout-sidebar-bg);
    box-shadow: var(--layout-sidebar-shadow);
    transform: none;
  }

  .sidebar-collapsed .sidebar {
    transform: none;
  }

  .sidebar-panel {
    width: 100%;
    border: 0;
    box-shadow: none;
  }

  .header,
  .main,
  .footer {
    width: calc(100% - var(--home-sidebar-width));
    margin-left: var(--home-sidebar-width);
    transition: width 0.24s ease, margin-left 0.24s ease;
  }

  .sidebar-collapsed .sidebar {
    width: var(--home-sidebar-collapsed-width);
  }

  .sidebar-collapsed .header,
  .sidebar-collapsed .main,
  .sidebar-collapsed .footer {
    width: calc(100% - var(--home-sidebar-collapsed-width));
    margin-left: var(--home-sidebar-collapsed-width);
  }

  .sidebar-collapsed .logo-container {
    justify-content: center;
    padding-inline: 0.5rem;
  }

  .sidebar-collapsed .menu-container {
    padding-inline: 0.55rem;
  }

  .sidebar-collapsed .menu-section-label {
    display: none;
  }

  .sidebar-collapsed .menu-section + .menu-section {
    padding-top: 0.55rem;
    border-top: 1px solid var(--layout-sidebar-border);
  }

  .sidebar-collapsed .menu-item {
    justify-content: center;
    padding-inline: 0.25rem;
  }

  .sidebar-collapsed .item-name,
  .sidebar-collapsed .sidebar-footer {
    display: none;
  }

  .sidebar-collapsed .item-icon {
    width: 2.4rem;
    height: 2.4rem;
    flex-basis: 2.4rem;
    font-size: 1.15rem;
  }

  .subscription-banner {
    flex-direction: row;
  }

  .subscription-banner-section {
    padding-top: 1.5rem;
  }

  .footer-content {
    padding-inline: 1.35rem;
  }
}

@media (prefers-reduced-motion: reduce) {
  .menu-toggle,
  .user-info,
  .menu-item,
  .sidebar,
  .header,
  .main,
  .footer,
  .item-icon {
    transition: none;
  }
}
</style>
