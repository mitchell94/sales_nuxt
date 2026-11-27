export const buildInvoicePdfFilename = (invoiceCode: string, format: 'ticket' | 'a4' = 'ticket') => {
  const code = invoiceCode.trim().replace(/\s+/g, '').toUpperCase()
  return `${code}${format === 'a4' ? '-A4' : ''}.pdf`
}
