<script setup>
// imports
import { computed, nextTick, onBeforeUnmount, onMounted, reactive, ref, useId, watch } from 'vue'

// props & emits
const props = defineProps({
  modelValue: {
    type: [String, null],
    default: null,
  },
  inputStyle: {
    type: Object,
    default: () => ({}),
  },
  disabled: {
    type: Boolean,
    default: false,
  },
})

const emit = defineEmits(['update:modelValue'])

const hours = Array.from({ length: 24 }, (_, hour) => ({
  label: hour % 12 === 0 ? 12 : hour % 12,
  timeFormat24: hour.toString().padStart(2, '0'),
  meridiem: hour < 12 ? 'AM' : 'PM',
}))
const minutes = Array.from({ length: 12 }, (_, index) => (index * 5).toString().padStart(2, '0'))

// data
const ctTimePicker = ref(null)
const trigger = ref(null)
const pickerContainer = ref(null)
const isShown = ref(false)
const activePanel = ref('hour')
const meridiemSelected = ref('AM')
const hourSelected = ref(hours[0])
const minuteSelected = ref('00')
const pickerPosition = reactive({ top: '0px', left: '0px' })

// composables
const pickerId = `ct-time-picker-${useId()}`

// functions
function setTimeFromModel(value) {
  const match = typeof value === 'string' ? /^(\d{1,2}):(\d{2})(?::\d{2})?$/.exec(value) : null
  const parsedHour = match ? Number(match[1]) : 0
  const parsedMinute = match ? Number(match[2]) : 0
  const isValid =
    Number.isInteger(parsedHour) &&
    Number.isInteger(parsedMinute) &&
    parsedHour >= 0 &&
    parsedHour <= 23 &&
    parsedMinute >= 0 &&
    parsedMinute <= 59

  const totalMinutes = isValid
    ? Math.round((parsedHour * 60 + parsedMinute) / 5) * 5 % (24 * 60)
    : 0
  const normalizedHour = Math.floor(totalMinutes / 60)
  const normalizedMinute = totalMinutes % 60
  const hour = hours[normalizedHour]

  meridiemSelected.value = hour.meridiem
  hourSelected.value = hour
  minuteSelected.value = normalizedMinute.toString().padStart(2, '0')
}

function updatePickerPosition() {
  if (!trigger.value || !pickerContainer.value) return

  const gap = 8
  const viewportPadding = 8
  const triggerRect = trigger.value.getBoundingClientRect()
  const pickerRect = pickerContainer.value.getBoundingClientRect()
  const maxLeft = Math.max(viewportPadding, window.innerWidth - pickerRect.width - viewportPadding)
  const left = Math.min(Math.max(triggerRect.left, viewportPadding), maxLeft)
  const fitsBelow = triggerRect.bottom + gap + pickerRect.height <= window.innerHeight - viewportPadding
  const top = fitsBelow
    ? triggerRect.bottom + gap
    : Math.max(viewportPadding, triggerRect.top - pickerRect.height - gap)

  pickerPosition.left = `${left}px`
  pickerPosition.top = `${top}px`
}

async function openPicker() {
  if (props.disabled) return
  isShown.value = true
  await nextTick()
  updatePickerPosition()
}

function closePicker({ restoreFocus = false } = {}) {
  isShown.value = false
  if (restoreFocus) nextTick(() => trigger.value?.focus())
}

function handleDocumentClick(event) {
  if (ctTimePicker.value && !ctTimePicker.value.contains(event.target)) closePicker()
}

function handleKeydown(event) {
  if (event.key === 'Escape' && isShown.value) closePicker({ restoreFocus: true })
}

function selectHour(hour) {
  hourSelected.value = hour
  activePanel.value = 'minute'
}

function selectMeridiem(meridiem) {
  meridiemSelected.value = meridiem
  hourSelected.value =
    hoursOfMeridiem.value.find((hour) => hour.label === hourSelected.value.label) ||
    hoursOfMeridiem.value[0]
}

// computed
const hoursOfMeridiem = computed(() =>
  hours.filter((hour) => hour.meridiem === meridiemSelected.value)
)
const finalShowTime = computed(
  () => `${hourSelected.value.label}:${minuteSelected.value} ${meridiemSelected.value}`
)
const finalSendTime = computed(
  () => `${hourSelected.value.timeFormat24}:${minuteSelected.value}:00`
)

// watchers
watch(
  () => props.modelValue,
  (value) => {
    setTimeFromModel(value)
    if (!value) emit('update:modelValue', finalSendTime.value)
  },
  { immediate: true }
)

watch(finalSendTime, (value) => {
  if (value !== props.modelValue) emit('update:modelValue', value)
})

watch(
  () => props.disabled,
  (disabled) => {
    if (disabled) closePicker()
  }
)

// lifecycle
onMounted(() => {
  document.addEventListener('click', handleDocumentClick)
  document.addEventListener('keydown', handleKeydown)
  window.addEventListener('resize', updatePickerPosition)
  window.addEventListener('scroll', updatePickerPosition, true)
})

onBeforeUnmount(() => {
  document.removeEventListener('click', handleDocumentClick)
  document.removeEventListener('keydown', handleKeydown)
  window.removeEventListener('resize', updatePickerPosition)
  window.removeEventListener('scroll', updatePickerPosition, true)
})
</script>

<template>
  <div ref="ctTimePicker" class="ct-time-picker">
    <button
      ref="trigger"
      type="button"
      class="ct-time-trigger form-control"
      :style="inputStyle"
      :disabled="disabled"
      :aria-expanded="isShown"
      :aria-controls="pickerId"
      aria-haspopup="dialog"
      aria-label="Seleccionar hora"
      @click="isShown ? closePicker() : openPicker()"
    >
      <span>{{ finalShowTime }}</span>
      <svg viewBox="0 0 24 24" aria-hidden="true" class="ct-time-icon">
        <circle cx="12" cy="12" r="9" />
        <path d="M12 7v5l3 2" />
      </svg>
    </button>

    <div
      v-if="isShown"
      :id="pickerId"
      ref="pickerContainer"
      class="ct-picker-container"
      :style="pickerPosition"
      role="dialog"
      aria-label="Selector de hora"
      @click.stop
    >
      <header class="ct-picker-header">
        <div>
          <span class="ct-picker-eyebrow">Hora seleccionada</span>
          <strong>{{ finalShowTime }}</strong>
        </div>
        <button
          type="button"
          class="ct-icon-button"
          aria-label="Cerrar selector de hora"
          @click="closePicker({ restoreFocus: true })"
        >
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="m7 7 10 10M17 7 7 17" />
          </svg>
        </button>
      </header>

      <div class="ct-picker-body">
        <div class="ct-panel-tabs" role="group" aria-label="Seleccionar hora o minuto">
          <button
            type="button"
            :class="{ active: activePanel === 'hour' }"
            :aria-pressed="activePanel === 'hour'"
            @click="activePanel = 'hour'"
          >
            Hora
          </button>
          <button
            type="button"
            :class="{ active: activePanel === 'minute' }"
            :aria-pressed="activePanel === 'minute'"
            @click="activePanel = 'minute'"
          >
            Minuto
          </button>
        </div>

        <div v-if="activePanel === 'hour'" class="ct-option-grid" aria-label="Horas">
          <button
            v-for="hour in hoursOfMeridiem"
            :key="hour.timeFormat24"
            type="button"
            :class="{ active: hourSelected.timeFormat24 === hour.timeFormat24 }"
            :aria-pressed="hourSelected.timeFormat24 === hour.timeFormat24"
            :aria-label="`${hour.label} ${hour.meridiem}`"
            @click="selectHour(hour)"
          >
            {{ hour.label }}
          </button>
        </div>

        <div v-else class="ct-option-grid" aria-label="Minutos">
          <button
            v-for="minute in minutes"
            :key="minute"
            type="button"
            :class="{ active: minuteSelected === minute }"
            :aria-pressed="minuteSelected === minute"
            :aria-label="`${minute} minutos`"
            @click="minuteSelected = minute"
          >
            {{ minute }}
          </button>
        </div>

        <div class="ct-meridiem-toggle" role="group" aria-label="Periodo del día">
          <button
            v-for="meridiem in ['AM', 'PM']"
            :key="meridiem"
            type="button"
            :class="{ active: meridiemSelected === meridiem }"
            :aria-pressed="meridiemSelected === meridiem"
            @click="selectMeridiem(meridiem)"
          >
            {{ meridiem }}
          </button>
        </div>
      </div>

      <footer class="ct-picker-footer">
        <button type="button" class="ct-done-button" @click="closePicker({ restoreFocus: true })">
          Listo
        </button>
      </footer>
    </div>
  </div>
</template>

<style scoped>
.ct-time-picker {
  /* Paleta autocontenida para permitir reutilizar el componente fuera del sistema. */
  --ct-time-primary: var(--color-primary);
  --ct-time-primary-hover: var(--color-primary-hover);
  --ct-time-selection: var(--color-primary);
  --ct-time-text: var(--color-primary-hover);
  --ct-time-on-primary: var(--color-on-primary);
  --ct-time-surface: var(--color-surface);
  --ct-time-surface-muted: var(--color-accent);
  --ct-time-border: var(--color-border);
  --ct-time-muted: var(--color-secondary);
  --ct-time-focus: var(--color-focus-ring);
  --ct-time-overlay: color-mix(in srgb, var(--color-dark) 18%, transparent);
  --ct-time-overlay-hover: color-mix(in srgb, var(--color-dark) 30%, transparent);
  --ct-time-control-shadow: var(--field-shadow);
  --ct-time-shadow: var(--surface-shadow);

  position: relative;
  width: 100%;
}

.ct-time-trigger {
  display: flex;
  align-items: center;
  justify-content: space-between;
  width: 100%;
  text-align: left;
  cursor: pointer;
  transition: border-color 160ms ease, box-shadow 160ms ease;
}

.ct-time-trigger:hover:not(:disabled) {
  border-color: var(--ct-time-primary);
}

.ct-time-trigger:focus-visible {
  border-color: var(--ct-time-selection);
  box-shadow: 0 0 0 0.2rem var(--ct-time-focus);
  outline: none;
}

.ct-time-trigger:disabled {
  cursor: not-allowed;
}

.ct-time-icon {
  width: 1.15rem;
  height: 1.15rem;
  flex: 0 0 auto;
  fill: none;
  stroke: var(--ct-time-primary);
  stroke-width: 1.8;
  stroke-linecap: round;
  stroke-linejoin: round;
}

.ct-picker-container {
  position: fixed;
  z-index: 1056;
  width: min(288px, calc(100vw - 16px));
  max-height: calc(100vh - 16px);
  overflow-x: hidden;
  overflow-y: auto;
  border: 1px solid var(--ct-time-border);
  border-radius: 12px;
  background: var(--ct-time-surface);
  box-shadow: var(--ct-time-shadow);
  user-select: none;
}

.ct-picker-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 1rem;
  padding: 0.85rem 1rem;
  background: var(--ct-time-primary);
  color: var(--ct-time-on-primary);
}

.ct-picker-header > div {
  display: grid;
  gap: 0.1rem;
}

.ct-picker-eyebrow {
  font-size: 0.7rem;
  font-weight: 600;
  letter-spacing: 0.04em;
  opacity: 0.8;
  text-transform: uppercase;
}

.ct-picker-header strong {
  font-size: 1.55rem;
  line-height: 1.15;
}

.ct-icon-button {
  display: inline-grid;
  width: 2rem;
  height: 2rem;
  flex: 0 0 auto;
  place-items: center;
  padding: 0;
  border: 0;
  border-radius: 50%;
  background: var(--ct-time-overlay);
  color: var(--ct-time-on-primary);
  cursor: pointer;
  transition: background-color 160ms ease;
}

.ct-icon-button:hover {
  background: var(--ct-time-overlay-hover);
}

.ct-icon-button svg {
  width: 1.2rem;
  height: 1.2rem;
  fill: none;
  stroke: currentColor;
  stroke-width: 2;
  stroke-linecap: round;
}

.ct-picker-body {
  padding: 0.85rem;
}

.ct-panel-tabs,
.ct-meridiem-toggle {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  padding: 3px;
  border-radius: 8px;
  background: var(--ct-time-surface-muted);
}

.ct-panel-tabs button,
.ct-meridiem-toggle button {
  min-height: 2.25rem;
  padding: 0.35rem 0.75rem;
  border: 0;
  border-radius: 6px;
  background: transparent;
  color: var(--ct-time-muted);
  font-size: 0.8rem;
  font-weight: 700;
  cursor: pointer;
  transition: background-color 160ms ease, color 160ms ease, box-shadow 160ms ease;
}

.ct-panel-tabs button.active,
.ct-meridiem-toggle button.active {
  background: var(--ct-time-surface);
  box-shadow: var(--ct-time-control-shadow);
  color: var(--ct-time-text);
}

.ct-option-grid {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 0.35rem;
  min-height: 11.15rem;
  padding: 0.75rem 0;
}

.ct-option-grid button {
  min-width: 2.75rem;
  min-height: 2.75rem;
  padding: 0.25rem;
  border: 1px solid transparent;
  border-radius: 8px;
  background: transparent;
  color: var(--ct-time-text);
  font-weight: 650;
  cursor: pointer;
  transition: background-color 160ms ease, border-color 160ms ease, color 160ms ease;
}

.ct-option-grid button:hover:not(.active) {
  border-color: var(--ct-time-border);
  background: var(--ct-time-surface-muted);
}

.ct-option-grid button.active {
  border-color: var(--ct-time-selection);
  background: var(--ct-time-selection);
  color: var(--ct-time-on-primary);
}

.ct-picker-container button:focus-visible {
  outline: 3px solid var(--ct-time-focus);
  outline-offset: 1px;
}

.ct-picker-footer {
  display: flex;
  justify-content: flex-end;
  padding: 0 0.85rem 0.85rem;
}

.ct-done-button {
  min-height: 2.25rem;
  padding: 0.4rem 1rem;
  border: 1px solid var(--ct-time-primary);
  border-radius: 7px;
  background: var(--ct-time-primary);
  color: var(--ct-time-on-primary);
  font-size: 0.85rem;
  font-weight: 700;
  cursor: pointer;
  transition: background-color 160ms ease, border-color 160ms ease;
}

.ct-done-button:hover {
  border-color: var(--ct-time-primary-hover);
  background: var(--ct-time-primary-hover);
}

@media (prefers-reduced-motion: reduce) {
  .ct-time-picker *,
  .ct-time-picker *::before,
  .ct-time-picker *::after {
    scroll-behavior: auto !important;
    transition-duration: 0.01ms !important;
  }
}
</style>
