<script setup lang="ts">
// imports
import ItemList from '~/components/home/inventory/items/ItemList.vue'
import LotList from '~/components/home/inventory/lots/LotList.vue'
import MovementList from '~/components/home/inventory/movements/MovementList.vue'
import PurchaseList from '~/components/home/inventory/purchases/PurchaseList.vue'
import SupplierList from '~/components/home/inventory/suppliers/SupplierList.vue'

definePageMeta({
  layout: 'home',
  middleware: 'auth',
})

// composables
useSeoMeta({
  title: 'Admin | Inventario',
  robots: 'noindex, nofollow',
})

const { canAny } = useAuthorization()

const sections = {
  items: ItemList,
  lots: LotList,
  movements: MovementList,
  suppliers: SupplierList,
  purchases: PurchaseList,
}

type SectionKey = keyof typeof sections
const tabs: { key: SectionKey; label: string; permissions: string[] }[] = [
  {
    key: 'items',
    label: 'Productos',
    permissions: ['inventory.items.list'],
  },
  {
    key: 'lots',
    label: 'Lotes',
    permissions: ['inventory.lots.list'],
  },
  {
    key: 'movements',
    label: 'Movimientos',
    permissions: ['inventory.movements.list'],
  },
  {
    key: 'suppliers',
    label: 'Proveedores',
    permissions: ['inventory.suppliers.list'],
  },
  {
    key: 'purchases',
    label: 'Compras',
    permissions: ['inventory.purchases.list'],
  },
]

// data
const section = ref<SectionKey>('items')

// computed
const visibleTabs = computed(() => tabs.filter((tab) => canAny(tab.permissions)))
// watchers
watchEffect(() => {
  if (!visibleTabs.value.some((tab) => tab.key === section.value)) {
    section.value = visibleTabs.value[0]?.key ?? 'items'
  }
})
</script>

<template>
  <section class="index-section">
    <div class="container-fluid">
      <h1 class="page-title">Inventario</h1>
      <div class="module-tabs">
        <ul class="nav nav-pills" role="tablist" aria-label="Secciones de inventario">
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
