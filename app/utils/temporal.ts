import { Temporal } from '@js-temporal/polyfill'

const defaultTimeZone = 'America/Lima'

/**
 * Obtiene la zona horaria de la aplicación configurada en runtimeConfig o usa una por defecto ('America/Lima').
 */
const getApplicationTimeZone = () => {
  const configured = useRuntimeConfig().public.BILLING_TIME_ZONE
  return String(configured || defaultTimeZone).trim()
}

/**
 * Obtiene la fecha de hoy como un PlainDate (sin hora ni zona horaria) en la zona horaria de la aplicación.
 */
const todayPlainDate = (timeZone = getApplicationTimeZone()) =>
  Temporal.Now.plainDateISO(timeZone)

/**
 * Obtiene la fecha y hora actuales como un ZonedDateTime en la zona horaria especificada.
 */
const nowZonedDateTime = (timeZone = getApplicationTimeZone()) =>
  Temporal.Now.zonedDateTimeISO(timeZone)

/**
 * Convierte una cadena de texto en formato 'YYYY-MM-DD' a un objeto PlainDate de Temporal.
 * Valida estrictamente el formato de entrada.
 */
const parsePlainDate = (value: string) => {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) throw new Error('Fecha inválida')
  return Temporal.PlainDate.from(value)
}

/**
 * Convierte una cadena de texto en formato de hora a un objeto PlainTime de Temporal.
 */
const parsePlainTime = (value: string) => Temporal.PlainTime.from(value)

/**
 * Convierte una cadena de texto en formato ISO 8601 a un objeto Instant de Temporal.
 */
const parseInstant = (value: string) => Temporal.Instant.from(value)

/**
 * Convierte una marca de tiempo UTC (Instant) a un PlainDate local usando la zona horaria de la aplicación.
 */
const instantToPlainDate = (value: string, timeZone = getApplicationTimeZone()) =>
  parseInstant(value).toZonedDateTimeISO(timeZone).toPlainDate()

/**
 * Compara dos fechas en formato 'YYYY-MM-DD'. Retorna -1 si left < right, 0 si son iguales, y 1 si left > right.
 */
const comparePlainDates = (left: string, right: string) =>
  Temporal.PlainDate.compare(parsePlainDate(left), parsePlainDate(right))

const startOfDay = Temporal.PlainTime.from('00:00')

/**
 * Calcula los segundos transcurridos desde el inicio del día hasta la hora provista.
 */
const plainTimeToSeconds = (value: string | Temporal.PlainTime) => {
  const time = typeof value === 'string' ? parsePlainTime(value) : value
  return startOfDay.until(time, { largestUnit: 'hour' }).total({ unit: 'second' })
}

/**
 * Convierte una cantidad de segundos transcurridos desde el inicio del día en un objeto PlainTime.
 */
const secondsToPlainTime = (totalSeconds: number) => {
  if (!Number.isInteger(totalSeconds) || totalSeconds < 0 || totalSeconds >= 86400) {
    throw new Error('Segundos inválidos')
  }

  return startOfDay.add({ seconds: totalSeconds })
}

/**
 * Compara dos horas. Retorna -1 si left < right, 0 si son iguales, y 1 si left > right.
 */
const comparePlainTimes = (
  left: string | Temporal.PlainTime,
  right: string | Temporal.PlainTime,
) => {
  const leftTime = typeof left === 'string' ? parsePlainTime(left) : left
  const rightTime = typeof right === 'string' ? parsePlainTime(right) : right
  return Temporal.PlainTime.compare(leftTime, rightTime)
}

/**
 * Calcula la diferencia absoluta en segundos entre dos horas.
 */
const diffPlainTimesInSeconds = (
  left: string | Temporal.PlainTime,
  right: string | Temporal.PlainTime,
) => Math.abs(plainTimeToSeconds(left) - plainTimeToSeconds(right))

/**
 * Formatea una fecha 'YYYY-MM-DD' en formato legible (ej: DD/MM/YYYY) para la configuración regional (locale) especificada.
 */
const formatPlainDate = (value?: string | null, locale = 'es-PE') => {
  if (!value) return '-'
  try {
    return parsePlainDate(value).toLocaleString(locale, {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
    })
  } catch {
    return value
  }
}

/**
 * Formatea un instante ISO UTC en una cadena con fecha y hora localizada (ej: DD/MM/YYYY HH:mm).
 */
const formatInstant = (
  value?: string | null,
  locale = 'es-PE',
  timeZone = getApplicationTimeZone(),
) => {
  if (!value) return '-'
  try {
    return parseInstant(value).toZonedDateTimeISO(timeZone).toLocaleString(locale, {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
    })
  } catch {
    return value
  }
}

export {
  Temporal,
  comparePlainDates,
  comparePlainTimes,
  defaultTimeZone,
  diffPlainTimesInSeconds,
  formatInstant,
  formatPlainDate,
  getApplicationTimeZone,
  instantToPlainDate,
  nowZonedDateTime,
  parseInstant,
  parsePlainDate,
  parsePlainTime,
  plainTimeToSeconds,
  secondsToPlainTime,
  todayPlainDate,
}
