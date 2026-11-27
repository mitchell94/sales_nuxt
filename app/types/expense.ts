export type ExpenseCategory =
  | 'rent'
  | 'utilities'
  | 'payroll'
  | 'professional_fee'
  | 'maintenance'
  | 'supplies'
  | 'laboratory'
  | 'taxes'
  | 'other'

export type ExpenseStatus = 'pending' | 'paid' | 'cancelled'

export type ExpensePayment = {
  id: string
  date: string
  amount: number
  method: string
  notes: string | null
  reversedAt?: string | null
  reversalReason?: string | null
}

export type Expense = {
  id: string
  supplierId: string | null
  supplierName: string | null
  expenseDate: string
  dueDate: string | null
  category: ExpenseCategory
  description: string
  documentType: string | null
  documentNumber: string | null
  amount: number
  paidAmount: number
  balance: number
  status: ExpenseStatus
  notes: string | null
  cancelledAt?: string | null
  cancellationReason?: string | null
  createdAt: string | null
  payments: ExpensePayment[]
}

export type ExpenseCategoryOption = {
  value: ExpenseCategory
  label: string
}
