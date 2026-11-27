<script setup lang="ts">
// imports
import type { FiscalEmitter } from '~/composables/useFiscalEmitter'
import BusinessBillingSettings from '~/components/home/business/BusinessBillingSettings.vue'
import InvoiceSeriesManager from '~/components/home/electronic-invoicing/InvoiceSeriesManager.vue'
import FiscalEmitterManager from '~/components/home/business/FiscalEmitterManager.vue'

// composables
const { can } = useAuthorization()

// data
const selectedEmitter = ref<FiscalEmitter | null>(null)
const fiscalEmitterRefreshKey = ref(0)

// functions
const refreshFiscalEmitterConsumers = () => {
  fiscalEmitterRefreshKey.value += 1
}

// computed
const canManageFiscalEmitters = computed(() => can('fiscal-emitters.manage'))
</script>

<template>
  <div class="section-container">
    <FiscalEmitterManager
      @select="selectedEmitter = $event"
      @changed="refreshFiscalEmitterConsumers"
    />
    <BusinessBillingSettings
      v-if="selectedEmitter"
      :fiscal-emitter-id="selectedEmitter.id"
      :emitter-name="selectedEmitter.legalName"
      :emission-profile="selectedEmitter.emissionProfile"
    />
    <div
      v-if="canManageFiscalEmitters && !selectedEmitter"
      class="alert alert-info mb-0"
      role="status"
    >
      Selecciona “Configurar perfil” en un emisor para gestionar su configuración SUNAT.
    </div>
    <InvoiceSeriesManager :fiscal-emitter-refresh-key="fiscalEmitterRefreshKey" />
  </div>
</template>
