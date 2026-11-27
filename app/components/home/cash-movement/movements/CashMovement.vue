<script setup lang="ts">
// imports
import CashExpense from '~/components/home/cash-movement/movements/CashExpense.vue'
import CashIncome from '~/components/home/cash-movement/movements/CashIncome.vue'

// data
const movementSection = ref('income')
</script>

<template>
  <div class="section-container">
    <div class="card">
      <div class="card-body">
        <div class="card-head">
          <div>
            <h2 class="card-title">Movimientos</h2>
            <p class="card-subtitle">
              Registra y consulta ingresos y egresos desde una sola vista operativa.
            </p>
          </div>
        </div>

        <ul class="nav nav-pills" role="tablist" aria-label="Tipos de movimiento">
          <li class="nav-item">
            <button
              type="button"
              role="tab"
              class="nav-link"
              :aria-selected="movementSection === 'income'"
              :class="{ active: movementSection === 'income' }"
              @click="movementSection = 'income'"
            >
              Ingresos
            </button>
          </li>

          <li class="nav-item">
            <button
              type="button"
              role="tab"
              class="nav-link"
              :class="{ active: movementSection === 'expense' }"
              :aria-selected="movementSection === 'expense'"
              @click="movementSection = 'expense'"
            >
              Egresos
            </button>
          </li>
        </ul>
      </div>
    </div>

    <div class="movement-single" role="tabpanel" tabindex="0">
      <KeepAlive>
        <component :is="movementSection === 'income' ? CashIncome : CashExpense"></component>
      </KeepAlive>
    </div>
  </div>
</template>
