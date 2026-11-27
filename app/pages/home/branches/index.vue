<script setup lang="ts">
import type { Branch } from '~/types/branch'

definePageMeta({ layout: 'home', middleware: 'auth' })
useSeoMeta({ title: 'Admin | Sucursales', robots: 'noindex, nofollow' })

const { can } = useAuthorization()
const { getRequestErrorMessage } = useRequestFeedback()
const { success, error: showError } = useToast()
const { listBranches, createBranch, updateBranch, createWarehouse, listSellers, createSeller } = useBranches()
const branches = ref<Branch[]>([])
const selectedBranchId = ref('')
const sellers = ref<Awaited<ReturnType<typeof listSellers>>>([])
const loading = ref(false)
const saving = ref(false)
const newBranch = reactive({ name: '', code: '', cashMode: 'shared' as Branch['cashMode'], address: '' })
const newWarehouse = reactive({ name: '', code: '' })
const newSeller = reactive({ firstName: '', lastName: '', documentNumber: '', username: '', email: '', phone: '' })

const refresh = async () => {
  loading.value = true
  try {
    branches.value = await listBranches()
    if (!branches.value.some((branch) => branch.id === selectedBranchId.value)) selectedBranchId.value = branches.value[0]?.id || ''
    if (selectedBranchId.value) sellers.value = await listSellers(selectedBranchId.value)
  } catch (error) {
    showError(getRequestErrorMessage(error, 'No se pudieron cargar las sucursales'))
  } finally {
    loading.value = false
  }
}

const submitBranch = async () => {
  saving.value = true
  try {
    await createBranch(newBranch)
    Object.assign(newBranch, { name: '', code: '', cashMode: 'shared', address: '' })
    success('Sucursal creada')
    await refresh()
  } catch (caughtError) { showError(getRequestErrorMessage(caughtError, 'No se pudo crear la sucursal')) } finally { saving.value = false }
}

const saveMode = async (branch: Branch, value: Branch['cashMode']) => {
  try {
    await updateBranch(branch.id, { cashMode: value })
    success('Modo de caja actualizado')
    await refresh()
  } catch (caughtError) { showError(getRequestErrorMessage(caughtError, 'No se pudo actualizar la sucursal')) }
}

const submitWarehouse = async () => {
  if (!selectedBranchId.value) return
  try {
    await createWarehouse(selectedBranchId.value, newWarehouse)
    Object.assign(newWarehouse, { name: '', code: '' })
    success('Almacén creado')
    await refresh()
  } catch (caughtError) { showError(getRequestErrorMessage(caughtError, 'No se pudo crear el almacén')) }
}

const submitSeller = async () => {
  if (!selectedBranchId.value) return
  try {
    const response = await createSeller(selectedBranchId.value, { ...newSeller })
    Object.assign(newSeller, { firstName: '', lastName: '', documentNumber: '', username: '', email: '', phone: '' })
    sellers.value = await listSellers(selectedBranchId.value)
    success(response.seller.emailDelivery?.sent ? 'Vendedor creado y correo de activación enviado' : `Vendedor creado. Enlace de activación: ${response.seller.activationUrl}`)
  } catch (caughtError) { showError(getRequestErrorMessage(caughtError, 'No se pudo asignar el vendedor')) }
}

watch(selectedBranchId, async (id) => { if (id) sellers.value = await listSellers(id) })
onMounted(refresh)
</script>

<template>
  <section class="index-section">
    <div class="container-fluid">
      <h1 class="page-title">Sucursales</h1>
      <div class="row g-4">
        <div v-if="can('branches.create')" class="col-12 col-xl-4">
          <div class="card border-0 shadow-sm"><div class="card-body">
            <h2 class="h5 mb-3">Nueva sucursal</h2>
            <form class="d-grid gap-3" @submit.prevent="submitBranch">
              <input v-model="newBranch.name" class="form-control" placeholder="Nombre" required>
              <input v-model="newBranch.code" class="form-control" placeholder="Código" required maxlength="40">
              <input v-model="newBranch.address" class="form-control" placeholder="Dirección (opcional)">
              <select v-model="newBranch.cashMode" class="form-select"><option value="shared">Una caja compartida</option><option value="per_seller">Caja por vendedor</option></select>
              <button class="btn btn-primary" :disabled="saving">Crear sucursal</button>
            </form>
          </div></div>
        </div>
        <div class="col-12" :class="can('branches.create') ? 'col-xl-8' : ''">
          <div v-if="loading" class="text-muted">Cargando sucursales…</div>
          <div v-else-if="!branches.length" class="alert alert-info">Aún no hay sucursales.</div>
          <div v-else class="d-grid gap-3">
            <article v-for="branch in branches" :key="branch.id" class="card border-0 shadow-sm"><div class="card-body">
              <div class="d-flex flex-wrap justify-content-between gap-3 align-items-start">
                <div><h2 class="h5 mb-1">{{ branch.name }}</h2><div class="text-muted small">Código {{ branch.code }} · {{ branch.isActive ? 'Activa' : 'Inactiva' }}</div></div>
                <div v-if="can('branches.update')" class="d-flex align-items-center gap-2"><label class="small" :for="`cash-${branch.id}`">Caja</label><select :id="`cash-${branch.id}`" :value="branch.cashMode" class="form-select form-select-sm" @change="saveMode(branch, ($event.target as HTMLSelectElement).value as Branch['cashMode'])"><option value="shared">Compartida</option><option value="per_seller">Por vendedor</option></select></div>
              </div>
              <p v-if="branch.address" class="text-muted mt-2 mb-3">{{ branch.address }}</p>
              <h3 class="h6 mt-3">Almacenes</h3>
              <ul class="list-group list-group-flush mb-3"><li v-for="warehouse in branch.warehouses" :key="warehouse.id" class="list-group-item px-0">{{ warehouse.name }} <span class="text-muted">({{ warehouse.code }})</span></li></ul>
              <form v-if="selectedBranchId === branch.id && can('warehouses.create')" class="row g-2 mb-3" @submit.prevent="submitWarehouse"><div class="col"><input v-model="newWarehouse.name" class="form-control form-control-sm" placeholder="Nuevo almacén" required></div><div class="col-auto"><input v-model="newWarehouse.code" class="form-control form-control-sm" placeholder="Código" required></div><div class="col-auto"><button class="btn btn-sm btn-outline-primary">Agregar</button></div></form>
              <div class="d-flex justify-content-between align-items-center"><h3 class="h6 mb-0">Vendedores asignados</h3><button class="btn btn-sm btn-link" @click="selectedBranchId = branch.id">Administrar</button></div>
              <ul v-if="selectedBranchId === branch.id" class="list-group list-group-flush my-2"><li v-for="seller in sellers" :key="seller.id" class="list-group-item px-0">{{ seller.firstName }} {{ seller.lastName }} · {{ seller.email || seller.userId }}</li></ul>
              <form v-if="selectedBranchId === branch.id && can('sellers.create')" class="row g-2 mt-2" @submit.prevent="submitSeller">
                <div class="col-12 col-md-6"><input v-model="newSeller.firstName" class="form-control form-control-sm" placeholder="Nombres" required></div>
                <div class="col-12 col-md-6"><input v-model="newSeller.lastName" class="form-control form-control-sm" placeholder="Apellidos" required></div>
                <div class="col-12 col-md-4"><input v-model="newSeller.documentNumber" class="form-control form-control-sm" placeholder="Documento" required></div>
                <div class="col-12 col-md-4"><input v-model="newSeller.username" class="form-control form-control-sm" placeholder="Usuario" required></div>
                <div class="col-12 col-md-4"><input v-model="newSeller.email" class="form-control form-control-sm" type="email" placeholder="Correo" required></div>
                <div class="col-12 col-md-6"><input v-model="newSeller.phone" class="form-control form-control-sm" placeholder="Teléfono (opcional)"></div>
                <div class="col-12 col-md-6"><button class="btn btn-sm btn-outline-primary w-100">Crear vendedor</button></div>
              </form>
            </div></article>
          </div>
        </div>
      </div>
    </div>
  </section>
</template>
