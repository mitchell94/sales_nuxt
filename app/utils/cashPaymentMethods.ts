import type { CashSessionMethodTotal } from '~/types/cash'

const CASH_PAYMENT_METHOD_LABELS: Record<string, string> = {
  cash: 'Efectivo',
  card: 'Tarjeta',
  transfer: 'Transferencia',
  yape: 'Yape',
  plin: 'Plin',
}

export const getCashPaymentMethodLabel = (method: string | null | undefined) => {
  if (!method) return 'Sin metodo'

  return CASH_PAYMENT_METHOD_LABELS[method] ?? method
}

export const getSortedCashMethodTotals = (items?: CashSessionMethodTotal[] | null) =>
  [...(items ?? [])].sort((left, right) => right.amount - left.amount)
