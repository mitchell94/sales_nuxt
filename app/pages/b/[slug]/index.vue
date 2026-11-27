<script setup lang="ts">
// composables
const route = useRoute()

await navigateTo(`/b/${String(route.params.slug || '').trim()}/login`, {
  replace: true,
})
</script>
