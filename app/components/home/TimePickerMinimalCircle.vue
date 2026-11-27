<script setup>
// props & emits
const { modelValue, inputStyle, disabled } = defineProps({
  modelValue: {
    type: [String, null],
    default: null,
  },
  inputStyle: {
    type: Object,
    default: {},
  },
  disabled: {
    type: [Boolean],
    default: false,
  },
})

const emit = defineEmits(['update:modelValue'])

const hours = Array.from({ length: 24 }, (_, i) => {
  let label = i % 12 === 0 ? 12 : i % 12
  let timeFormat24 = i.toString().padStart(2, '0')
  let meridiem = i < 12 ? 'AM' : 'PM'
  return { label, timeFormat24, meridiem }
})

// data
const ctTimePicker = ref(null)
const ctPickerContainer = ref(null)
const ctPickerContainerRight = ref(null)
const ctPickerContainerBottom = ref(null)

const isShown = ref(false)
const timerToggle = ref(true)

const minutes = Array.from({ length: 12 }, (_, i) => (i * 5).toString().padStart(2, '0'))

const meridiemSelected = ref('AM')
const hourSelected = ref(null)
const hourToShow = ref('12')
const hourToSend = ref('00')
const minuteToSend = ref('00')

// functions
const closePicker = (event) => {
  if (ctTimePicker.value && !ctTimePicker.value.contains(event.target)) isShown.value = false
}

const selectHour = (hour) => {
  hourSelected.value = hour
  timerToggle.value = false
}

// computed
const hoursOfMeridiem = computed(() => hours.filter((h) => h.meridiem === meridiemSelected.value))

const finalShowTime = computed(
  () => `${hourToShow.value}:${minuteToSend.value} ${meridiemSelected.value}`,
)

const finalSendTime = computed(() => `${hourToSend.value}:${minuteToSend.value}:00`)

// watchers
watch(ctPickerContainer, (newValue) => {
  if (!newValue) return
  const { innerWidth: vw, innerHeight: vh } = window
  const ctPC = ctPickerContainer.value.getBoundingClientRect()

  if (ctPC.top + ctPC.height > vh) {
    ctPickerContainerBottom.value = '10px'
  }

  if (ctPC.left + ctPC.width + 10 > vw) {
    ctPickerContainerRight.value = '10px'
  }
})

watch(meridiemSelected, () => {
  const match = hourSelected.value
    ? hoursOfMeridiem.value.find((h) => h.label === hourSelected.value.label)
    : null
  hourSelected.value = match || hoursOfMeridiem.value[0]
})

watch(hourSelected, (newValue) => {
  if (newValue) {
    hourToShow.value = newValue.label
    hourToSend.value = newValue.timeFormat24
  }
})

watch(
  () => modelValue,
  (newValue) => {
    if (!newValue) {
      // Si es null, asigna por defecto
      meridiemSelected.value = 'AM'
      hourSelected.value = hours.find((h) => h.timeFormat24 === '00')
      hourToShow.value = '12'
      hourToSend.value = '00'
      minuteToSend.value = '00'
      emit('update:modelValue', '00:00:00')
      return
    }

    const [h, m] = newValue.split(':')
    const hour = parseInt(h)
    const minute = parseInt(m)
    const roundedMinute = Math.round(minute / 5) * 5
    const normalizedHour = roundedMinute === 60 ? (hour + 1) % 24 : hour
    const normalizedMinute = roundedMinute === 60 ? 0 : roundedMinute

    meridiemSelected.value = normalizedHour < 12 ? 'AM' : 'PM'

    const hourObj = hours.find((h) => parseInt(h.timeFormat24) === normalizedHour)
    if (hourObj) {
      hourSelected.value = hourObj
      hourToShow.value = hourObj.label
      hourToSend.value = hourObj.timeFormat24
    }

    minuteToSend.value = normalizedMinute.toString().padStart(2, '0')
  },
  { immediate: true },
)

watch(finalSendTime, (newValue) => {
  emit('update:modelValue', newValue)
})

// lifecycle
onMounted(() => {
  document.addEventListener('click', closePicker)
})

onBeforeUnmount(() => {
  document.removeEventListener('click', closePicker)
})
</script>

<template>
  <div class="ct-time-picker" ref="ctTimePicker">
    <input
      type="text"
      class="form-control"
      :style="inputStyle"
      readonly
      :disabled="disabled"
      :value="finalShowTime"
      @click="isShown = true"
    />
    <div
      class="ct-picker-container"
      :style="{ bottom: ctPickerContainerBottom, right: ctPickerContainerRight }"
      ref="ctPickerContainer"
      @click.stop
      v-if="isShown"
    >
      <div class="ct-show-time">
        {{ finalShowTime }}
        <div class="ct-picker-close" @click="isShown = false">
          <svg
            xmlns="http://www.w3.org/2000/svg"
            width="24"
            height="24"
            fill="none"
            stroke="currentColor"
            stroke-width="2"
            stroke-linecap="round"
            stroke-linejoin="round"
            class="icon-cerrar"
          >
            <line x1="18" y1="6" x2="6" y2="18" />
            <line x1="6" y1="6" x2="18" y2="18" />
          </svg>
        </div>
      </div>

      <div class="ct-timer-container">
        <div class="ct-timer" :class="timerToggle ? 'ct-timer-front' : 'ct-timer-back'">
          <div
            v-for="(hour, index) in hoursOfMeridiem"
            :key="`${hour.timeFormat24}-${hour.meridiem}`"
            :class="{ active: hourSelected?.label === hour.label }"
            @click="selectHour(hour)"
          >
            <span class="">
              {{ hour.label }}
            </span>
          </div>
        </div>

        <div class="ct-timer" :class="timerToggle ? 'ct-timer-back' : 'ct-timer-front'">
          <div
            v-for="(minute, index) in minutes"
            :key="minute"
            :class="{ active: minute === minuteToSend }"
            @click="minuteToSend = minute"
          >
            <span class="">
              {{ minute }}
            </span>
          </div>
        </div>

        <div class="ct-timer-toggle">
          <button
            class="ct-hour-btn"
            :class="timerToggle ? 'ct-timer-toggle-active' : ''"
            @click="timerToggle = true"
          >
            HORA
          </button>
          <button
            class="ct-minute-btn"
            @click="timerToggle = false"
            :class="timerToggle ? '' : 'ct-timer-toggle-active'"
          >
            MINUTO
          </button>
        </div>
      </div>

      <div class="ct-meridiem-toggle">
        <div
          class="ct-am-btn"
          :class="meridiemSelected === 'AM' ? 'ct-meridiem-toggle-active' : ''"
          @click="meridiemSelected = 'AM'"
        >
          AM
        </div>
        <div
          class="ct-pm-btn"
          :class="meridiemSelected === 'PM' ? 'ct-meridiem-toggle-active' : ''"
          @click="meridiemSelected = 'PM'"
        >
          PM
        </div>
      </div>
    </div>
  </div>

  <!-- Modo de uso -->

  <!-- 

  <TimePickerMinimal v-model="timeField" />

  <TimePickerMinimal 
    v-model="timeField" 
    :input-style="{ 'background-color': 'var(--color-surface)', 'border-color': 'var(--color-border)' }"
    :is-disabled="disabledValue"
  />

  timeField => 'HH:mm:ii' 

  HH: 01... 23 
  mm: 00, 05, 10..., 55 
  ii: 00 

  disabledValue => true/false

  -->
</template>

<style scoped>
.ct-time-picker {
  --side-length: 240px;
  --ct-circle-primary: var(--color-primary);
  --ct-circle-primary-hover: var(--color-primary-hover);
  --ct-circle-selection: var(--color-primary);
  --ct-circle-text: var(--color-primary-hover);
  --ct-circle-muted: var(--color-secondary);
  --ct-circle-on-primary: var(--color-on-primary);
  --ct-circle-surface: var(--color-surface);
  --ct-circle-surface-muted: var(--color-accent);
  --ct-circle-control: var(--color-accent-hover);
  --ct-circle-border: var(--color-border);
  --ct-circle-shadow: rgba(var(--color-shadow-rgb), 0.2);
  position: relative;
}

.ct-picker-container {
  position: fixed;
  z-index: 999;
  border-radius: 15px;
  box-shadow: 0 8px 24px var(--ct-circle-shadow);
  background-color: var(--ct-circle-surface);
  user-select: none;
}

.ct-show-time {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 10px 15px;
  border-radius: 10px 10px 0 0;
  box-shadow: 0 2px 6px var(--ct-circle-shadow);
  background-color: var(--ct-circle-primary);
  font-size: 2rem;
  font-weight: 600;
  color: var(--ct-circle-on-primary);
}

.ct-picker-close {
  right: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 5px;
  border-radius: 50%;
  background-color: var(--ct-circle-primary-hover);
  color: var(--ct-circle-on-primary);
  cursor: pointer;
}

.ct-timer-container {
  position: relative;
  display: flex;
  align-items: center;
  justify-content: center;
  width: var(--side-length);
  height: var(--side-length);
  margin: 10px;
  border-radius: 5px;
  background-color: var(--ct-circle-surface-muted);
}

.ct-timer {
  position: absolute;
  display: flex;
  width: var(--side-length);
  height: var(--side-length);
  border-radius: 10px;
  transition:
    transform 1s ease,
    opacity 1s ease;
}

.ct-timer div {
  position: absolute;
  display: flex;
  align-items: center;
  justify-content: center;
  width: calc(var(--side-length) * 0.205);
  height: calc(var(--side-length) * 0.205);
  border-radius: 50%;
  font-size: 1.3rem;
  font-weight: 600;
  color: var(--ct-circle-text);
  cursor: pointer;
}

.ct-timer div.active {
  background-color: var(--ct-circle-selection);
  color: var(--ct-circle-on-primary);
}

.ct-timer div:nth-child(1) {
  transform: translateX(calc(var(--side-length) * 0.5 - 50%));
}

.ct-timer div:nth-child(2) {
  transform: translateX(calc(var(--side-length) * 0.75 - 50%));
}

.ct-timer div:nth-child(3) {
  transform: translateX(calc(var(--side-length) - 100%))
    translateY(calc(var(--side-length) * 0.25 - 50%));
}

.ct-timer div:nth-child(4) {
  transform: translateX(calc(var(--side-length) - 100%))
    translateY(calc(var(--side-length) * 0.5 - 50%));
}

.ct-timer div:nth-child(5) {
  transform: translateX(calc(var(--side-length) - 100%))
    translateY(calc(var(--side-length) * 0.75 - 50%));
}

.ct-timer div:nth-child(6) {
  transform: translateX(calc(var(--side-length) * 0.75 - 50%))
    translateY(calc(var(--side-length) - 100%));
}

.ct-timer div:nth-child(7) {
  transform: translateX(calc(var(--side-length) * 0.5 - 50%))
    translateY(calc(var(--side-length) - 100%));
}

.ct-timer div:nth-child(8) {
  transform: translateX(calc(var(--side-length) * 0.25 - 50%))
    translateY(calc(var(--side-length) - 100%));
}

.ct-timer div:nth-child(9) {
  transform: translateY(calc(var(--side-length) * 0.75 - 50%));
}

.ct-timer div:nth-child(10) {
  transform: translateY(calc(var(--side-length) * 0.5 - 50%));
}

.ct-timer div:nth-child(11) {
  transform: translateY(calc(var(--side-length) * 0.25 - 50%));
}

.ct-timer div:nth-child(12) {
  transform: translateX(calc(var(--side-length) * 0.25 - 50%));
}

.ct-timer-front {
  z-index: 2;
}

.ct-timer-back {
  z-index: 1;
  opacity: 0;
  transform: scale(0.6);
}

.ct-timer-toggle {
  z-index: 3;
  display: flex;
  flex-direction: column;
}

.ct-hour-btn,
.ct-minute-btn {
  min-width: calc(var(--side-length) * 0.36);
  border: none;
  background-color: var(--ct-circle-control);
  font-family: monospace;
  font-weight: 600;
  color: var(--ct-circle-muted);
  padding-block: 5px;
}

.ct-hour-btn {
  border-radius: 5px 5px 0 0;
}

.ct-minute-btn {
  margin-top: 3px;
  border-radius: 0 0 5px 5px;
}

.ct-timer-toggle-active {
  background-color: var(--ct-circle-primary);
  color: var(--ct-circle-on-primary);
}

.ct-meridiem-toggle {
  z-index: 1;
  display: flex;
  width: 100%;
  padding: 5px 20px 15px 20px;
  cursor: pointer;
}

.ct-am-btn,
.ct-pm-btn {
  display: flex;
  justify-content: center;
  width: 50%;
  padding: 8px 8px;
  border: 3px solid var(--ct-circle-border);
  background-color: var(--ct-circle-control);
  font-weight: 600;
  color: var(--ct-circle-muted);
}

.ct-am-btn {
  border-radius: 8px 0 0 8px;
}

.ct-pm-btn {
  border-radius: 0 8px 8px 0;
}

.ct-meridiem-toggle-active {
  border: 3px solid var(--ct-circle-border);
  background-color: var(--ct-circle-surface);
  color: var(--ct-circle-text);
}
</style>
