<script setup lang="ts">
type Pagination = {
  total: number
  page: number
  limit: number
  totalPages: number
}

// props & emits
const props = defineProps<{
  pagination: Pagination
}>()

const emit = defineEmits<{
  prev: []
  next: []
  changeLimit: [limit: number]
}>()

// computed
const start = computed(() => {
  return (props.pagination.page - 1) * props.pagination.limit + 1
})

const end = computed(() => {
  return Math.min(props.pagination.page * props.pagination.limit, props.pagination.total)
})
</script>

<template>
  <div class="pagination-toolbar d-flex justify-content-between align-items-center" v-if="pagination.total > 0">
    <select
      class="form-select form-select-sm pagination-select"
      :value="pagination.limit"
      @change="emit('changeLimit', Number(($event.target as HTMLSelectElement).value))"
    >
      <option :value="10">10</option>
      <option :value="25">25</option>
      <option :value="50">50</option>
    </select>

    <div class="pagination-summary text-muted small mx-4">
      Mostrando {{ start }} - {{ end }} de {{ pagination.total }}
    </div>

    <div class="d-flex gap-2" v-if="pagination.totalPages > 1">
      <button class="btn btn-sm btn-sky-cd pagination-button" :disabled="pagination.page === 1" @click="emit('prev')">
        Anterior
      </button>
      <button class="btn btn-sm btn-sky-cd pagination-button" :disabled="pagination.page === pagination.totalPages" @click="emit('next')">
        Siguiente
      </button>
    </div>
  </div>
</template>
