import {
  Temporal,
  formatInstant,
  instantToPlainDate,
  parsePlainDate,
  todayPlainDate,
} from '~/utils/temporal'

type DateFormat = 'DD-MM-YYYY' | 'YYYY-MM-DD' | 'DD/MM/YYYY' | 'YYYY/MM/DD'
type DateInput = string | Temporal.PlainDate

export function useDate() {
  const toPlainDate = (date: DateInput): Temporal.PlainDate => {
    if (date instanceof Temporal.PlainDate) return date
    try {
      return parsePlainDate(date)
    } catch {
      return instantToPlainDate(date)
    }
  }

  const toDateInputValue = (date?: DateInput | null): string => {
    if (!date) return ''
    if (typeof date === 'string') {
      try {
        return parsePlainDate(date).toString()
      } catch {
        return instantToPlainDate(date).toString()
      }
    }
    return formatDate(date)
  }

  const formatDate = (
    date: DateInput = todayPlainDate(),
    format: DateFormat = 'YYYY-MM-DD',
  ): string => {
    const d = toPlainDate(date)
    const year = d.year
    const month = String(d.month).padStart(2, '0')
    const day = String(d.day).padStart(2, '0')

    switch (format) {
      case 'DD-MM-YYYY':
        return `${day}-${month}-${year}`
      case 'YYYY-MM-DD':
        return `${year}-${month}-${day}`
      case 'DD/MM/YYYY':
        return `${day}/${month}/${year}`
      case 'YYYY/MM/DD':
        return `${year}/${month}/${day}`
      default:
        return `${year}-${month}-${day}`
    }
  }

  const formatDateTime = (date: string, locale = 'es-PE'): string =>
    formatInstant(date, locale)

  const compareDates = (
    date1: DateInput,
    date2: DateInput,
  ): 'before' | 'after' | 'same' => {
    const comparison = Temporal.PlainDate.compare(toPlainDate(date1), toPlainDate(date2))
    if (comparison < 0) return 'before'
    if (comparison > 0) return 'after'
    return 'same'
  }

  const isBefore = (d1: DateInput, d2: DateInput) => compareDates(d1, d2) === 'before'

  const isAfter = (d1: DateInput, d2: DateInput) => compareDates(d1, d2) === 'after'

  const isSame = (d1: DateInput, d2: DateInput) => compareDates(d1, d2) === 'same'

  const addDays = (date: DateInput, number = 1): string =>
    formatDate(toPlainDate(date).add({ days: number }))

  const subtractDays = (date: DateInput, number = 1): string =>
    formatDate(toPlainDate(date).subtract({ days: number }))

  return {
    formatDate,
    formatDateTime,
    toDateInputValue,
    compareDates,
    isBefore,
    isAfter,
    isSame,
    addDays,
    subtractDays,
  }
}
