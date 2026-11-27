<script setup lang="ts">
// imports
import Swal from 'sweetalert2'
import Pagination from '~/components/home/Pagination.vue'

import SupplierForm from '~/components/home/inventory/suppliers/SupplierForm.vue'

import type { Supplier } from '~/types/inventory'
import type { PaginationMeta } from '~/types/pagination'


// composables
const { getSuppliers, deactivateSupplier } = useInventorySuppliers()

const { success, error } = useToast()
const { getRequestErrorMessage } = useRequestFeedback()

const { can } = useAuthorization()
const { getStatusBadgeClass, translateStatus } = useUiLabels()

// data
const suppliers = ref<Supplier[]>([])
const search = ref('')
const isActiveFilter = ref('true')
const pagination = ref<PaginationMeta | null>(null)
const { page, limit, nextPage, prevPage, changeLimit, getPaginationFallback } = usePagination()
const isSupplierFormOpen = ref(false)
const selectedSupplier = ref<Supplier | null>(null)

// functions
const loadSuppliers = async () => {
  const response = await getSuppliers({
    search: search.value || null,
    isActive: isActiveFilter.value || null,
    page: String(page.value),
    limit: String(limit.value),
  })

  if (response.success) {
    suppliers.value = response.suppliers
    pagination.value = response.pagination ?? getPaginationFallback(response.suppliers.length)
  }
}

const resetAndLoadSuppliers = () => {
  if (page.value !== 1) {
    page.value = 1
    return
  }

  loadSuppliers()
}

const openCreateSupplier = () => {
  selectedSupplier.value = null
  isSupplierFormOpen.value = true
}

const openEditSupplier = (supplier: Supplier) => {
  selectedSupplier.value = supplier
  isSupplierFormOpen.value = true
}

const closeSupplierForm = () => {
  isSupplierFormOpen.value = false
  selectedSupplier.value = null
}

const handleSupplierSaved = () => {
  closeSupplierForm()
  loadSuppliers()
}

const openDeactivate = async (supplier: Supplier) => {
  const result = await Swal.fire({
    title: 'Inactivar proveedor',
    text: 'El proveedor quedará inactivo para nuevas compras, pero su historial se conservará.',
    icon: 'warning',
    showCancelButton: true,
    confirmButtonText: 'Sí, inactivar',
    cancelButtonText: 'Cancelar',
  })

  if (!result.isConfirmed) return

  try {
    const response = await deactivateSupplier(supplier.id)
    if (response.success) {
      success('Proveedor inactivado')
      loadSuppliers()
    }
  } catch (caughtError) {
    error(getRequestErrorMessage(caughtError, 'No se pudo inactivar el proveedor'))
  }
}

// computed
const canManageSuppliers = computed(
  () => can('inventory.suppliers.create') || can('inventory.suppliers.update'),
)

// watchers
watch([search, isActiveFilter], () => {
  resetAndLoadSuppliers()
})

watch([page, limit], () => {
  loadSuppliers()
})

// lifecycle
onMounted(() => {
  loadSuppliers()
})

onBeforeRouteLeave(() => {
  closeSupplierForm()
})

</script>

<template>
  <div class="section-container">
    <div class="card card-form">
        <div class="card-body">
          <div class="row gx-3 data-toolbar">
            <div class="col-12 col-md-5 order-1 order-md-1">
              <input
                v-model="search"
                type="text"
                class="form-control"
                placeholder="Proveedor o documento"
              />
            </div>
            <div class="col-12 col-md-3 order-2 order-md-2 mt-3 mt-md-0">
              <select v-model="isActiveFilter" class="form-select">
                <option value="true">Activos</option>
                <option value="false">Inactivos</option>
              </select>
            </div>
            <div class="col-12 col-md-auto ms-auto order-3 order-md-3 d-flex justify-content-end mt-3 mt-md-0" v-if="canManageSuppliers">
              <button
                class="btn btn-primary-cd"
                @click="openCreateSupplier"
              >
                <span class="las la-plus me-1" aria-hidden="true"></span>Nuevo
              </button>
            </div>
          </div>

          <div class="table-responsive mt-3">
            <table class="table table-sm table-bordered cd-data-table">
              <thead>
                <tr>
                  <th>PROVEEDOR</th>
                  <th>DOCUMENTO</th>
                  <th>CONTACTO</th>
                  <th>TELÉFONO</th>
                  <th>ESTADO</th>
                  <th
                    v-if="
                      can('inventory.suppliers.update') || can('inventory.suppliers.deactivate')
                    "
                    class="table-actions"
                  >
                    ACCIONES
                  </th>
                </tr>
              </thead>
              <tbody>
                <tr v-for="supplier in suppliers" :key="supplier.id">
                  <td>
                    <div class="fw-semibold">{{ supplier.name }}</div>
                    <small v-if="supplier.email" class="text-muted">{{ supplier.email }}</small>
                  </td>
                  <td>{{ supplier.documentNumber || '-' }}</td>
                  <td>{{ supplier.contactName || '-' }}</td>
                  <td>{{ supplier.phone || '-' }}</td>
                  <td>
                    <span :class="getStatusBadgeClass(supplier.isActive ? 'active' : 'inactive')">
                      {{ translateStatus(supplier.isActive ? 'active' : 'inactive') }}
                    </span>
                  </td>
                  <td
                    v-if="
                      can('inventory.suppliers.update') || can('inventory.suppliers.deactivate')
                    "
                    class="table-actions"
                  >
                    <button
                      v-if="can('inventory.suppliers.update')"
                      class="btn btn-sm btn-out-secondary-cd"
                      title="Editar proveedor"
                      aria-label="Editar proveedor"
                      @click="openEditSupplier(supplier)"
                    >
                      <i class="las la-pen" aria-hidden="true"></i>
                    </button>
                    <button
                      v-if="supplier.isActive && can('inventory.suppliers.deactivate')"
                      class="btn btn-sm btn-out-error-cd"
                      title="Desactivar proveedor"
                      aria-label="Desactivar proveedor"
                      @click="openDeactivate(supplier)"
                    >
                      <i class="las la-ban" aria-hidden="true"></i>
                    </button>
                  </td>
                </tr>
                <tr v-if="suppliers.length === 0">
                  <td
                    :colspan="
                      can('inventory.suppliers.update') || can('inventory.suppliers.deactivate')
                        ? 6
                        : 5
                    "
                    class="text-center text-muted py-3"
                  >
                    Sin proveedores registrados
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
          <Pagination
            v-if="pagination"
            class="mt-3"
            :pagination="pagination"
            @prev="prevPage"
            @next="() => nextPage(pagination)"
            @changeLimit="changeLimit"
          />
        </div>
    </div>
  </div>
  <SupplierForm
    v-if="canManageSuppliers"
    :is-open="isSupplierFormOpen"
    :supplier="selectedSupplier"
    @close="closeSupplierForm"
    @saved="handleSupplierSaved"
  />
</template>
