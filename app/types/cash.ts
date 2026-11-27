export type PaymentMethod = 'cash' | 'card' | 'transfer' | 'yape' | 'plin'

export type CashSessionMethodTotal = {
  method: string | null
  amount: number
}

export type CashSessionSummary = {
  id: string
  branchId: string
  sellerUserId: string | null
  status: 'open' | 'closed'
  openingAmount: number
  expectedAmount: number
  closingAmountExpected: number | null
  closingAmountReal: number | null
  differenceAmount: number | null
  openedAt: string
  closedAt: string | null
  notes: string | null
  totals: {
    income: number
    expense: number
    incomeByMethod?: CashSessionMethodTotal[]
    expenseByMethod?: CashSessionMethodTotal[]
  }
}
