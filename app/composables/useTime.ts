import {
  comparePlainTimes,
  diffPlainTimesInSeconds,
  nowZonedDateTime,
  parsePlainTime,
  plainTimeToSeconds,
  secondsToPlainTime,
} from '~/utils/temporal'

export function useTime() {
  const formatTime = (time: string = '00:00:00') => {
    const parsed = parsePlainTime(time)
    const hour = parsed.hour
    const hour12 = hour % 12 === 0 ? 12 : hour % 12
    const meridiem = hour < 12 ? 'AM' : 'PM'
    const minute = String(parsed.minute).padStart(2, '0')

    return `${hour12}:${minute} ${meridiem}`
  }

  const toSeconds = (time: string | number) => {
    if (!time || typeof time !== 'string') return 0
    return plainTimeToSeconds(time)
  }

  const toTime = (totalSeconds: number) => {
    try {
      return secondsToPlainTime(totalSeconds).toString({ smallestUnit: 'second' })
    } catch {
      return '00:00:00'
    }
  }

  const isBefore = (timeA: string, timeB: string) => comparePlainTimes(timeA, timeB) < 0

  const isAfter = (timeA: string, timeB: string) => comparePlainTimes(timeA, timeB) > 0

  const isEqual = (timeA: string, timeB: string) => comparePlainTimes(timeA, timeB) === 0

  const diffInSeconds = (timeA: string, timeB: string) =>
    diffPlainTimesInSeconds(timeA, timeB)

  const getRoundedCurrentTime = () => {
    const now = nowZonedDateTime()
    const minutes = now.minute
    const roundedMinutes = Math.round(minutes / 5) * 5
    return now
      .with({ second: 0, millisecond: 0, microsecond: 0, nanosecond: 0 })
      .add({ minutes: roundedMinutes - minutes })
      .toPlainTime()
      .toString({ smallestUnit: 'second' })
  }

  const getRoundedCurrentTimeUp = () => {
    const now = nowZonedDateTime()
    const minutes = now.minute
    const roundedMinutes = Math.ceil(minutes / 5) * 5
    return now
      .with({ second: 0, millisecond: 0, microsecond: 0, nanosecond: 0 })
      .add({ minutes: roundedMinutes - minutes })
      .toPlainTime()
      .toString({ smallestUnit: 'second' })
  }

  return {
    formatTime,
    toSeconds,
    toTime,
    isBefore,
    isAfter,
    isEqual,
    diffInSeconds,
    getRoundedCurrentTime,
    getRoundedCurrentTimeUp,
  }
}
