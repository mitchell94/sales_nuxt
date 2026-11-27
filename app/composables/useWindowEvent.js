export function useWindowEvent(eventName, handler) {
  onMounted(() => {
    window.addEventListener(eventName, handler)
  })

  onBeforeUnmount(() => {
    window.removeEventListener(eventName, handler)
  })
}
