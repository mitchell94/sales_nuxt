export function useColors() {
  const { getChartColors } = useThemeColors()

  const getPalette = () => {
    const colors = getChartColors()
    return [colors.primary, colors.secondary, colors.info, colors.ocean, colors.success]
  }

  return {
    getPalette,
  }
}
