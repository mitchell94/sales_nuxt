import type { ECharts, EChartsOption } from '../utils/echarts-dashboard'

type EChartsModule = typeof import('../utils/echarts-dashboard')

export function useEChartsResize(element: Ref<HTMLDivElement | null>) {
  let chart: ECharts | null = null
  let observer: ResizeObserver | null = null
  let echartsModule: EChartsModule | null = null
  let initPromise: Promise<ECharts | null> | null = null
  let pendingOption: EChartsOption | null = null

  const loadECharts = async () => {
    if (!echartsModule) {
      echartsModule = await import('../utils/echarts-dashboard')
    }

    return echartsModule
  }

  const init = async () => {
    if (chart) return chart
    if (initPromise) return initPromise

    initPromise = (async () => {
      if (!element.value) return null

      const echarts = await loadECharts()

      if (!element.value) return null

      chart = echarts.init(element.value)

      observer?.disconnect()
      observer = new ResizeObserver(() => {
        chart?.resize()
      })
      observer.observe(element.value)

      if (pendingOption) {
        chart.setOption(pendingOption)
        pendingOption = null
      }

      return chart
    })()

    try {
      return await initPromise
    } finally {
      initPromise = null
    }
  }

  const setOption = async (option: EChartsOption) => {
    pendingOption = option
    const resolvedChart = await init()
    resolvedChart?.setOption(option)
  }

  onBeforeUnmount(() => {
    observer?.disconnect()
    observer = null
    chart?.dispose()
    chart = null
    pendingOption = null
  })

  return { init, setOption }
}
