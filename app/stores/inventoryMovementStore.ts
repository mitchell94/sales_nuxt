export const useInventoryMovementStore = defineStore('inventory-movement', () => {
  const refreshKey = ref<number>(1)

  const refresh = (): void => {
    refreshKey.value++
  }

  return { refreshKey, refresh }
})
