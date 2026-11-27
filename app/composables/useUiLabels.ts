const STATUS_LABELS: Record<string, string> = {
  active: 'Activo',
  archived: 'Archivado',
  annulled: 'Anulado',
  blocked: 'Bloqueado',
  inactive: 'Inactivo',
  pending_validation: 'Pendiente de validación',
  suspended: 'Suspendido',
  cancelled: 'Cancelado',
  canceled: 'Cancelado',
  pending: 'Pendiente',
  attended: 'Atendida',
  rescheduled: 'Reprogramada',
  payment_pending: 'Pago pendiente',
  partially_paid: 'Pago parcial',
  paid: 'Pagado',
  overdue: 'Vencido',
  draft: 'Borrador',
  depleted: 'Agotado',
  open: 'Abierto',
  closed: 'Cerrado',
  expired: 'Vencida',
  failed: 'Fallido',
  invalidated: 'Invalidado',
  confirmed: 'Confirmado',
  processing: 'Procesando',
  completed: 'Completado',
  created: 'Creado',
  submitting: 'Enviando',
  pending_submission: 'Pendiente de envío',
  requires_review: 'Requiere revisión',
  lead: 'Prospecto',
  trialing: 'Periodo de costo cero',
  trial: 'Periodo de costo cero',
  past_due: 'Pago vencido',
  referenced: 'Pago conservado',
  reversed: 'Revertido',
  unpaid: 'No pagado',
  presented: 'Presentada',
  accepted: 'Aceptada',
  accepted_with_observations: 'Aceptada con observaciones',
  partially_accepted: 'Aceptada parcialmente',
  rejected: 'Rechazada',
  error: 'Error',
  postponed: 'Postergada',
  received: 'Recibida',
  ready: 'Lista',
  valid: 'Vigente',
  not_applicable: 'No aplica',
  resolved: 'Resuelto',
  suspected: 'Sospechada',
  discarded: 'Descartado',
  in_progress: 'En progreso',
  voiding: 'Enviando baja',
  voiding_error: 'Error en baja',
  void_rejected: 'Baja rechazada',
  voided: 'Anulada',
  void: 'Anulada',
  credit_note_pending: 'Nota de crédito pendiente',
  fully_credited: 'Anulada con nota de crédito',
  void_pending: 'Baja pendiente',
  ticket_pending: 'Esperando respuesta SUNAT',
  issued: 'Emitida',
}

type StatusTone = 'success' | 'danger' | 'warning' | 'info' | 'neutral'

const STATUS_TONES: Record<string, StatusTone> = {
  active: 'success',
  archived: 'neutral',
  annulled: 'danger',
  accepted: 'success',
  accepted_with_observations: 'success',
  closed: 'neutral',
  blocked: 'danger',
  completed: 'success',
  attended: 'success',
  confirmed: 'success',
  paid: 'success',
  ready: 'success',
  received: 'success',
  resolved: 'success',
  trialing: 'info',
  trial: 'info',
  open: 'success',
  valid: 'success',
  created: 'warning',
  draft: 'warning',
  depleted: 'warning',
  in_progress: 'info',
  partially_accepted: 'warning',
  payment_pending: 'warning',
  partially_paid: 'warning',
  pending: 'warning',
  postponed: 'warning',
  rescheduled: 'warning',
  processing: 'info',
  submitting: 'info',
  pending_submission: 'warning',
  pending_validation: 'warning',
  suspected: 'warning',
  requires_review: 'danger',
  cancelled: 'danger',
  canceled: 'danger',
  expired: 'danger',
  failed: 'danger',
  inactive: 'neutral',
  discarded: 'neutral',
  invalidated: 'danger',
  issued: 'success',
  overdue: 'danger',
  past_due: 'danger',
  rejected: 'danger',
  referenced: 'neutral',
  reversed: 'danger',
  suspended: 'danger',
  unpaid: 'danger',
  void: 'danger',
  voided: 'danger',
  voiding: 'info',
  voiding_error: 'danger',
  void_rejected: 'danger',
  credit_note_pending: 'warning',
  fully_credited: 'danger',
  void_pending: 'warning',
  ticket_pending: 'info',
  not_applicable: 'neutral',
}

const BILLING_INTERVAL_LABELS: Record<string, string> = {
  daily: 'Diario',
  weekly: 'Semanal',
  monthly: 'Mensual',
  quarterly: 'Trimestral',
  semiannual: 'Semestral',
  annual: 'Anual',
  yearly: 'Anual',
}

const PROVIDER_LABELS: Record<string, string> = {
  culqi: 'Culqi',
}

const PAYMENT_METHOD_TYPE_LABELS: Record<string, string> = {
  card: 'Tarjeta',
  yape: 'Yape',
  culqi_order: 'PagoEfectivo / billetera',
}

const FLOW_TYPE_LABELS: Record<string, string> = {
  checkout: 'Checkout',
  culqi_order: 'Orden Culqi',
  culqi_direct_charge: 'Cargo directo Culqi',
}

const INVENTORY_MOVEMENT_TYPE_LABELS: Record<string, string> = {
  consumption: 'Consumo',
  loss: 'Merma',
  adjustment_out: 'Ajuste negativo',
  manual_entry: 'Entrada manual',
  adjustment_in: 'Ajuste positivo',
  purchase_entry: 'Compra',
  sale: 'Venta',
}

const EXPENSE_CATEGORY_LABELS: Record<string, string> = {
  rent: 'Alquiler',
  utilities: 'Servicios básicos',
  payroll: 'Planilla',
  professional_fee: 'Honorarios profesionales',
  maintenance: 'Mantenimiento',
  supplies: 'Suministros',
  laboratory: 'Servicios externos',
  taxes: 'Impuestos',
  other: 'Otro',
}

const INVENTORY_LOSS_REASON_LABELS: Record<string, string> = {
  loss: 'Pérdida',
  damage: 'Daño',
  expired: 'Vencimiento',
  prepared_unused: 'Preparado no utilizado',
}

const PAYMENT_METHOD_LABELS: Record<string, string> = {
  cash: 'Efectivo',
  card: 'Tarjeta',
  transfer: 'Transferencia',
  yape: 'Yape',
  plin: 'Plin',
}

export const useUiLabels = () => {
  const translateStatus = (status?: string | null) => {
    if (!status) return ''

    const normalized = status.trim().toLowerCase()
    return STATUS_LABELS[normalized] || status
  }

  const getStatusTone = (status?: string | null): StatusTone => {
    if (!status) return 'neutral'

    const normalized = status.trim().toLowerCase()
    return STATUS_TONES[normalized] || 'neutral'
  }

  const getStatusBadgeClass = (status?: string | null) =>
    `ui-status-badge ui-status-badge-${getStatusTone(status)}`

  const translateBillingInterval = (interval?: string | null) => {
    if (!interval) return ''

    const normalized = interval.trim().toLowerCase()
    return BILLING_INTERVAL_LABELS[normalized] || interval
  }

  const translateProvider = (provider?: string | null) => {
    if (!provider) return ''

    const normalized = provider.trim().toLowerCase()
    return PROVIDER_LABELS[normalized] || provider
  }

  const translatePaymentMethodType = (paymentMethodType?: string | null) => {
    if (!paymentMethodType) return ''

    const normalized = paymentMethodType.trim().toLowerCase()
    return PAYMENT_METHOD_TYPE_LABELS[normalized] || paymentMethodType
  }

  const translateFlowType = (flowType?: string | null) => {
    if (!flowType) return ''

    const normalized = flowType.trim().toLowerCase()
    return FLOW_TYPE_LABELS[normalized] || flowType
  }

  const translateInventoryMovementType = (type?: string | null) => {
    if (!type) return ''

    const normalized = type.trim().toLowerCase()
    return INVENTORY_MOVEMENT_TYPE_LABELS[normalized] || type
  }

  const translateExpenseCategory = (category?: string | null) => {
    if (!category) return ''

    const normalized = category.trim().toLowerCase()
    return EXPENSE_CATEGORY_LABELS[normalized] || category
  }

  const translateInventoryLossReason = (reason?: string | null) => {
    if (!reason) return ''

    const normalized = reason.trim().toLowerCase()
    return INVENTORY_LOSS_REASON_LABELS[normalized] || reason
  }

  const translatePaymentMethod = (method?: string | null) => {
    if (!method) return ''

    const normalized = method.trim().toLowerCase()
    return PAYMENT_METHOD_LABELS[normalized] || method
  }

  return {
    translateStatus,
    getStatusTone,
    getStatusBadgeClass,
    translateBillingInterval,
    translateProvider,
    translatePaymentMethodType,
    translateFlowType,
    translateInventoryMovementType,
    translateExpenseCategory,
    translateInventoryLossReason,
    translatePaymentMethod,
  }
}
