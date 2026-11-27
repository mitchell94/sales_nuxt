// https://nuxt.com/docs/api/configuration/nuxt-config
import { validateFrontendEnvironment } from './config/environment'

const buildEnvironment: Record<string, string | undefined> =
  {
    NUXT_PUBLIC_API_URL: 'http://localhost:3500',
    NUXT_PUBLIC_CULQI_CHECKOUT_SCRIPT_URL: 'https://js.culqi.com/checkout-js',
    NUXT_PUBLIC_CULQI_3DS_SCRIPT_URL: 'https://3ds.culqi.com',
    ...((globalThis as unknown as {
      process?: { env?: Record<string, string | undefined> }
    }).process?.env || {}),
  }
const lifecycleEvent = buildEnvironment.npm_lifecycle_event
const runtimeEnvironment = validateFrontendEnvironment(
  buildEnvironment,
  'sales_nuxt',
  {
    allowPlaceholders: lifecycleEvent === 'typecheck',
    requireExplicitEnvironment:
      lifecycleEvent === 'build' || lifecycleEvent === 'generate',
  },
)

export default defineNuxtConfig({
  compatibilityDate: '2026-07-13',
  devtools: { enabled: false },
  sourcemap: {
    client: false,
    server: false,
  },
  ssr: false,
  vite: {
    build: {
      sourcemap: false,
    },
  },
  css: [
    'bootstrap/dist/css/bootstrap.min.css',
    '@/assets/custom.css',
  ],
  modules: ['@pinia/nuxt'],
  imports: {
    dirs: ['stores'],
  },
  runtimeConfig: {
    public: {
      APP_ENVIRONMENT: runtimeEnvironment.environment,
      API_URL: '',
      CULQI_MODE: runtimeEnvironment.culqiMode,
      CULQI_PUBLIC_KEY: '',
      CULQI_CHECKOUT_SCRIPT_URL: 'https://js.culqi.com/checkout-js',
      CULQI_CHECKOUT_TITLE: 'Ventas',
      CULQI_3DS_SCRIPT_URL: 'https://3ds.culqi.com',
      CULQI_RSA_ID: '',
      CULQI_RSA_PUBLIC_KEY: '',
      BILLING_TIME_ZONE: 'America/Lima',
    },
  },
  hooks: {
    'pages:extend'(pages) {
      const updatePagePaths = (items: any[]) => {
        for (const page of items) {
          if (page.path === '/login') {
            page.path = '/b/:slug/login'
          } else if (typeof page.path === 'string' && page.path.startsWith('/home')) {
            page.path = `/b/:slug${page.path}`
          }

          if (page.children?.length) {
            updatePagePaths(page.children)
          }
        }
      }

      updatePagePaths(pages)
    },
  },
  nitro: {
    preset: 'static',
    output: {
      dir: 'app_sales_nuxt_deploy',
    },
    prerender: {
      crawlLinks: false,
      routes: ['/', '/b', '/200.html', '/404.html'],
    },
  },
})
