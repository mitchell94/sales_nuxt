export type PdfRgbColor = readonly [number, number, number]

const HEX_COLOR_PATTERN = /^#[0-9A-Fa-f]{6}$/
const resolvedThemeColors = new Map<string, PdfRgbColor>()

export const getThemeCssColor = (name: string) => {
  if (typeof window === 'undefined') return ''
  const color = window.getComputedStyle(document.documentElement).getPropertyValue(name).trim()
  if (!color) throw new Error(`No está definido el token visual ${name} en custom.css`)
  return color
}

export const getDefaultPdfBrandColor = () => getThemeCssColor('--color-primary')

export const getThemeCssRgb = (name: string): PdfRgbColor => {
  if (typeof window === 'undefined') throw new Error('Los colores del tema solo se pueden resolver en el navegador')
  const cachedColor = resolvedThemeColors.get(name)
  if (cachedColor) return cachedColor

  const probe = document.createElement('span')
  probe.style.color = `var(${name})`
  document.body.append(probe)
  const resolved = window.getComputedStyle(probe).color
  probe.remove()
  const channels = resolved.match(/[\d.]+/g)?.slice(0, 3).map(Number)
  if (!channels || channels.length !== 3) {
    throw new Error(`El token visual ${name} no resuelve a un color válido`)
  }
  const color = channels as unknown as PdfRgbColor
  resolvedThemeColors.set(name, color)
  return color
}

const normalizeHex = (value?: string | null) => {
  const color = (value?.trim() || getDefaultPdfBrandColor()).toUpperCase()
  if (!HEX_COLOR_PATTERN.test(color)) {
    if (value?.trim()) return normalizeHex()
    throw new Error('El color de marca del tema debe ser un color hexadecimal de seis dígitos')
  }
  return color
}

const hexToRgb = (value: string): PdfRgbColor => [
  Number.parseInt(value.slice(1, 3), 16),
  Number.parseInt(value.slice(3, 5), 16),
  Number.parseInt(value.slice(5, 7), 16),
]

const mix = (source: PdfRgbColor, target: PdfRgbColor, amount: number): PdfRgbColor => [
  Math.round(source[0] + (target[0] - source[0]) * amount),
  Math.round(source[1] + (target[1] - source[1]) * amount),
  Math.round(source[2] + (target[2] - source[2]) * amount),
]

export const getPdfBrandTheme = (value?: string | null) => {
  const primary = hexToRgb(normalizeHex(value))
  const white = hexToRgb(getThemeCssColor('--color-surface'))
  const darkBase = hexToRgb(getThemeCssColor('--color-dark'))

  return {
    primary,
    primaryDark: mix(primary, darkBase, 0.58),
    accent: mix(primary, white, 0.08),
    accentSoft: mix(primary, white, 0.9),
  }
}
