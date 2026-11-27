export const useCurrencyFormatter = () => {
  const formatCurrency = (value: number, currency = 'PEN') =>
    new Intl.NumberFormat('es-PE', {
      style: 'currency',
      currency,
      maximumFractionDigits: 2,
    }).format(value || 0)

  return {
    formatCurrency,
  }
}
