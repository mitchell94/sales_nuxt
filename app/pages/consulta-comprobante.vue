<script setup lang="ts">
definePageMeta({
  layout: false,
})

await navigateTo('/c?next=consulta-comprobante', { redirectCode: 302 })
</script>

<template>
  <main aria-busy="true" aria-label="Abriendo la consulta de comprobantes"></main>
</template>
