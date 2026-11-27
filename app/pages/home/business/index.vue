<script setup lang="ts">
// imports
import BusinessGeneral from '~/components/home/business/BusinessGeneral.vue'
import BusinessBillingDocuments from '~/components/home/business/BusinessBillingDocuments.vue'

definePageMeta({
  layout: 'home',
  middleware: 'auth',
})

// composables
useSeoMeta({
  title: 'Admin | Negocio',
  robots: 'noindex, nofollow',
})

const { canAny } = useAuthorization()
const sections = {
  general: BusinessGeneral,
  billingDocuments: BusinessBillingDocuments,
}

type SectionKey = keyof typeof sections
const tabs: { key: SectionKey; label: string; permissions: string[] }[] = [
  {
    key: 'general',
    label: 'Datos generales',
    permissions: ['business-profile.show'],
  },
  {
    key: 'billingDocuments',
    label: 'Comprobantes',
    permissions: ['business-billing.get-settings', 'invoice-series.list'],
  },
]

// data
const section = ref<SectionKey>('general')

// computed
const visibleTabs = computed(() => tabs.filter((tab) => canAny(tab.permissions)))
// watchers
watchEffect(() => {
  if (!visibleTabs.value.some((tab) => tab.key === section.value)) {
    section.value = visibleTabs.value[0]?.key ?? 'general'
  }
})
</script>
<template>
  <section class="index-section">
    <div class="container-fluid">
      <h1 class="page-title">Negocio</h1>
      <div class="module-tabs">
        <ul class="nav nav-pills" role="tablist" aria-label="Secciones de negocio">
          <li v-for="tab in visibleTabs" :key="tab.key" class="nav-item">
            <button
              type="button"
              role="tab"
              class="nav-link"
              :aria-selected="section === tab.key"
              :class="{ active: section === tab.key }"
              @click="section = tab.key"
            >
              {{ tab.label }}
            </button>
          </li>
        </ul>
      </div>
      <div class="module-tab-content" role="tabpanel" tabindex="0">
        <KeepAlive>
          <component :is="sections[section]"></component>
        </KeepAlive>
      </div>
    </div>
  </section>
</template>
