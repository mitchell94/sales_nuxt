export const useThemeColors = () => {
  const getCssVariable = (name: string) => {
    if (typeof window === 'undefined') return ''

    const value = window.getComputedStyle(document.documentElement).getPropertyValue(name).trim()
    if (!value) throw new Error(`No está definido el token visual ${name} en custom.css`)
    return value
  }

  const getChartColors = () => ({
    primary: getCssVariable('--chart-primary'),
    secondary: getCssVariable('--chart-neutral'),
    info: getCssVariable('--color-info'),
    ocean: getCssVariable('--color-ocean'),
    text: getCssVariable('--color-dark'),
    muted: getCssVariable('--color-text-muted'),
    border: getCssVariable('--color-border'),
    track: getCssVariable('--chart-track'),
    success: getCssVariable('--chart-income'),
    error: getCssVariable('--chart-expense'),
    warning: getCssVariable('--color-warning'),
  })

  return {
    getChartColors,
  }
}
