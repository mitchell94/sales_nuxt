import type { SubscriptionTaxRuleSnapshot } from '~/types/subscription'
import { getThemeCssColor, getThemeCssRgb } from '~/utils/pdfBrand'

type SubscriptionInvoicePdfIssuer = {
  legalName: string | null
  tradeName: string | null
  documentNumber: string | null
  email: string | null
  phone: string | null
}

type SubscriptionInvoicePdfLine = {
  description: string
  quantity: number
  unitPrice: number
  amount: number
}

type SubscriptionInvoicePdfPayload = {
  issuer: SubscriptionInvoicePdfIssuer | null
  tenantName: string
  tenantDocumentNumber: string | null
  invoiceNumber: string
  issueDate: string
  dueDate: string
  paidAt: string | null
  currency: string
  status: string
  electronicStatus: string
  submittedAt: string | null
  acceptedAt: string | null
  rejectedAt: string | null
  periodStart: string | null
  periodEnd: string | null
  subtotalAmount: number
  discountAmount: number
  taxAmount: number
  taxRuleSnapshot: SubscriptionTaxRuleSnapshot | null
  totalAmount: number
  sunatResponseCode: string | null
  sunatDescription: string | null
  sunatNotes: string[]
  items: SubscriptionInvoicePdfLine[]
}

type PdfInstance = InstanceType<(typeof import('jspdf'))['jsPDF']>

type LogoAsset = {
  dataUrl: string
  width: number
  height: number
}

type InfoPanelItem = {
  label: string
  value: string
}

type DetailRow = {
  description: string
  quantity: number
  unitPrice: number
  amount: number
}

const getColors = () => ({
  brand: getThemeCssRgb('--color-primary'),
  brandDark: getThemeCssRgb('--color-primary-hover'),
  accent: getThemeCssRgb('--color-secondary'),
  accentSoft: getThemeCssRgb('--color-accent'),
  ink: getThemeCssRgb('--color-dark'),
  muted: getThemeCssRgb('--color-text-muted'),
  line: getThemeCssRgb('--color-border'),
  panel: getThemeCssRgb('--color-surface'),
  panelStrong: getThemeCssRgb('--color-surface-muted'),
  white: getThemeCssRgb('--color-surface'),
  warningBg: getThemeCssRgb('--color-warning-soft'),
  warningText: getThemeCssRgb('--color-warning-hover'),
})

const PAGE = {
  marginX: 16,
  marginTop: 14,
  footerY: 286,
}

let cachedLogo: LogoAsset | null = null

const formatDate = (value?: string | null) => {
  if (!value) return '-'
  if (!value.includes('T')) return formatPlainDate(value)
  try {
    return parseInstant(value)
      .toZonedDateTimeISO(getApplicationTimeZone())
      .toPlainDate()
      .toLocaleString('es-PE', {
        day: '2-digit',
        month: '2-digit',
        year: 'numeric',
      })
  } catch {
    return value
  }
}

const formatDateTime = (value?: string | null) => formatInstant(value)

const formatMoney = (value: number, currency: string) =>
  new Intl.NumberFormat('es-PE', {
    style: 'currency',
    currency,
    maximumFractionDigits: 2,
  }).format(value || 0)

const formatTaxRate = (value: unknown) => {
  const rate = Number(value)
  return Number.isFinite(rate) ? rate.toFixed(2) : null
}

const makeTextBreakable = (value: string) =>
  value
    .split(/\s+/)
    .map((part) => (part.length > 24 ? part.replace(/([/\\?&=._:-])/g, '$1 ') : part))
    .join(' ')

const setTextColor = (pdf: PdfInstance, color: readonly [number, number, number]) => {
  pdf.setTextColor(color[0], color[1], color[2])
}

const setDrawColor = (pdf: PdfInstance, color: readonly [number, number, number]) => {
  pdf.setDrawColor(color[0], color[1], color[2])
}

const setFillColor = (pdf: PdfInstance, color: readonly [number, number, number]) => {
  pdf.setFillColor(color[0], color[1], color[2])
}

const loadImage = async (url: string, useThemeBrandColor = false) => {
  const response = await fetch(url)
  if (!response.ok) throw new Error('LOGO_NOT_FOUND')

  let blob = await response.blob()
  if (useThemeBrandColor && blob.type.includes('svg')) {
    const svg = await blob.text()
    const brand = getThemeCssColor('--color-primary')
    blob = new Blob([svg.replace(/fill="#[\da-fA-F]{3,8}"/g, `fill="${brand}"`)], {
      type: 'image/svg+xml',
    })
  }
  const objectUrl = URL.createObjectURL(blob)
  const image = new Image()

  try {
    image.src = objectUrl
    await image.decode()
    const width = image.naturalWidth || image.width || 1
    const height = image.naturalHeight || image.height || 1
    const canvas = document.createElement('canvas')
    canvas.width = width
    canvas.height = height
    const context = canvas.getContext('2d')
    if (!context) throw new Error('LOGO_CANVAS_UNAVAILABLE')
    context.drawImage(image, 0, 0, width, height)
    return {
      dataUrl: canvas.toDataURL('image/png'),
      width,
      height,
    }
  } finally {
    URL.revokeObjectURL(objectUrl)
  }
}

const loadLogo = async () => {
  if (cachedLogo) return cachedLogo

  for (const path of ['/images/logos/logotipo.svg', '/images/logos/logotipo.webp', '/images/logos/logo.webp']) {
    try {
      cachedLogo = await loadImage(path, path.endsWith('.svg'))
      return cachedLogo
    } catch {
      // Try next bundled logo format.
    }
  }

  return null
}

const createPdfLayout = async (pdf: PdfInstance) => {
  const logo = await loadLogo()
  const pageWidth = pdf.internal.pageSize.getWidth()
  const contentWidth = pageWidth - PAGE.marginX * 2
  const surfaceX = PAGE.marginX
  const surfaceWidth = contentWidth
  let cursorY = PAGE.marginTop

  const splitLines = (text: string, width: number, maxLines?: number) => {
    const lines = pdf.splitTextToSize(makeTextBreakable(text || '-'), width) as string[]

    if (!maxLines || lines.length <= maxLines) return lines

    const clipped = lines.slice(0, maxLines)
    const lastLine = clipped[maxLines - 1] || ''
    clipped[maxLines - 1] = lastLine.length > 1 ? `${lastLine.replace(/\s+$/g, '')}...` : '...'
    return clipped
  }

  const fitText = (text: string, width: number) => {
    const safeText = text || '-'
    if (pdf.getTextWidth(safeText) <= width) return safeText

    let clipped = safeText
    while (clipped.length > 3 && pdf.getTextWidth(`${clipped}...`) > width) {
      clipped = clipped.slice(0, -1)
    }

    return `${clipped.trimEnd()}...`
  }

  const ensureSpace = (height: number) => {
    if (cursorY + height <= PAGE.footerY) return
    pdf.addPage()
    cursorY = PAGE.marginTop
  }

  const drawLogo = (x: number, y: number, maxWidth: number, maxHeight: number) => {
    if (!logo) {
      pdf.setFont('helvetica', 'bold')
      pdf.setFontSize(14)
      setTextColor(pdf, getColors().white)
      pdf.text('Sistema de ventas', x, y + 8)
      return
    }

    const ratio = logo.width / logo.height
    const width = Math.min(maxWidth, maxHeight * ratio)
    const height = Math.min(maxHeight, width / ratio)
    pdf.addImage(logo.dataUrl, 'PNG', x, y, width, height, undefined, 'FAST')
  }

  const documentHeader = ({
    title,
    subtitle,
    number,
    status,
  }: {
    title: string
    subtitle: string
    number: string
    status: string
  }) => {
    setFillColor(pdf, getColors().brandDark)
    pdf.rect(0, 0, pageWidth, 44, 'F')
    setFillColor(pdf, getColors().brand)
    pdf.rect(0, 39, pageWidth, 5, 'F')
    setFillColor(pdf, getColors().accent)
    pdf.rect(0, 39, 86, 5, 'F')

    drawLogo(PAGE.marginX, 10, 49, 16)

    pdf.setFont('helvetica', 'normal')
    pdf.setFontSize(8)
    setTextColor(pdf, getThemeCssRgb('--color-brand-soft'))
    pdf.text(splitLines(subtitle, pageWidth - PAGE.marginX * 2 - 74, 2), PAGE.marginX, 31)

    setFillColor(pdf, getColors().white)
    pdf.roundedRect(pageWidth - PAGE.marginX - 64, 8, 64, 28, 3, 3, 'F')
    pdf.setFont('helvetica', 'bold')
    pdf.setFontSize(10.8)
    setTextColor(pdf, getColors().brandDark)
    pdf.text(fitText(title.toUpperCase(), 56), pageWidth - PAGE.marginX - 32, 17.5, { align: 'center' })
    pdf.setFontSize(8)
    setTextColor(pdf, getColors().muted)
    pdf.text(fitText(number, 56), pageWidth - PAGE.marginX - 32, 24.5, { align: 'center' })
    setFillColor(pdf, getColors().accentSoft)
    pdf.roundedRect(pageWidth - PAGE.marginX - 51, 28, 38, 5.2, 2, 2, 'F')
    pdf.setFontSize(7)
    setTextColor(pdf, getColors().accent)
    pdf.text(fitText(status || '-', 33), pageWidth - PAGE.marginX - 32, 31.8, { align: 'center' })

    cursorY = 53
  }

  const sectionTitle = (text: string) => {
    ensureSpace(12)
    pdf.setFont('helvetica', 'bold')
    pdf.setFontSize(9.6)
    setTextColor(pdf, getColors().brandDark)
    pdf.text(text, PAGE.marginX, cursorY)
    setFillColor(pdf, getColors().accent)
    pdf.rect(PAGE.marginX, cursorY + 2.2, pageWidth - (2 * PAGE.marginX), 0.4, 'F')
    cursorY += 6
  }

  const infoPanel = (items: InfoPanelItem[], columns = 2) => {
    const gap = 10
    const paddingY = 1
    const innerX = surfaceX
    const innerWidth = surfaceWidth
    const cellWidth = (innerWidth - gap * (columns - 1)) / columns
    const maxValueLines = columns === 1 ? 10 : 4
    const rows: Array<{
      items: Array<InfoPanelItem & { lines: string[] }>
      height: number
    }> = []

    for (let index = 0; index < items.length; index += columns) {
      const row = items.slice(index, index + columns).map((item) => ({
        ...item,
        lines: splitLines(item.value || '-', cellWidth, maxValueLines),
      }))
      const heights = row.map((item) => {
        pdf.setFont('helvetica', 'normal')
        pdf.setFontSize(8.2)
        return Math.max(9, item.lines.length * 3.6 + 5)
      })
      rows.push({ items: row, height: Math.max(...heights) })
    }

    const panelHeight = rows.reduce((height, row) => height + row.height + 2.5, paddingY)
    ensureSpace(panelHeight + 3)
    const panelStartY = cursorY

    cursorY = panelStartY + paddingY
    rows.forEach((row) => {
      row.items.forEach((item, column) => {
        const x = innerX + column * (cellWidth + gap)
        pdf.setFont('helvetica', 'bold')
        pdf.setFontSize(7.2)
        setTextColor(pdf, getColors().muted)
        pdf.text(item.label.toUpperCase(), x, cursorY)
        pdf.setFont('helvetica', 'normal')
        pdf.setFontSize(8.2)
        setTextColor(pdf, getColors().ink)
        pdf.text(item.lines, x, cursorY + 4.2)
      })
      cursorY += row.height + 2.5
    })

    cursorY = panelStartY + panelHeight + 6
  }

  const detailTable = (
    rows: DetailRow[],
    currency: string,
  ) => {
    sectionTitle('Detalle')
    ensureSpace(12)
    const rowX = surfaceX
    const rowWidth = surfaceWidth
    const descriptionX = rowX + 3
    const amountX = rowX + rowWidth - 3
    const unitPriceX = amountX - 36
    const quantityX = unitPriceX - 28
    const descriptionWidth = quantityX - descriptionX - 8
    const preparedRows = rows.map((item) => {
      const descriptionLines = splitLines(item.description, descriptionWidth, 5)
      return {
        ...item,
        descriptionLines,
        height: Math.max(7, descriptionLines.length * 3.7 + 2),
      }
    })
    const tableHeight = 8.5 + preparedRows.reduce((height, row) => height + row.height, 0)

    ensureSpace(tableHeight + 3)

    setFillColor(pdf, getColors().brandDark)
    pdf.roundedRect(rowX, cursorY, rowWidth, 7, 1.5, 1.5, 'F')
    pdf.setFont('helvetica', 'bold')
    pdf.setFontSize(7.5)
    setTextColor(pdf, getColors().white)
    pdf.text('Concepto', descriptionX, cursorY + 4.7)
    pdf.text('Cant.', quantityX, cursorY + 4.7, { align: 'right' })
    pdf.text('P.U.', unitPriceX, cursorY + 4.7, { align: 'right' })
    pdf.text('Importe', amountX, cursorY + 4.7, { align: 'right' })
    cursorY += 8.5

    preparedRows.forEach((item, index) => {
      if (index % 2 === 0) {
        setFillColor(pdf, getColors().white)
        pdf.rect(rowX, cursorY - 2.5, rowWidth, item.height, 'F')
      }
      pdf.setFont('helvetica', 'normal')
      pdf.setFontSize(8)
      setTextColor(pdf, getColors().ink)
      pdf.text(item.descriptionLines, descriptionX, cursorY + 1.7)
      pdf.text(fitText(String(item.quantity), 12), quantityX, cursorY + 1.7, { align: 'right' })
      pdf.text(fitText(formatMoney(item.unitPrice, currency), 28), unitPriceX, cursorY + 1.7, { align: 'right' })
      pdf.text(fitText(formatMoney(item.amount, currency), 31), amountX, cursorY + 1.7, { align: 'right' })
      cursorY += item.height
      setDrawColor(pdf, getColors().line)
      pdf.setLineWidth(0.15)
      pdf.line(rowX, cursorY - 2, rowX + rowWidth, cursorY - 2)
    })

    cursorY += 6
  }

  const totalsPanel = (rows: Array<{ label: string; value: string; strong?: boolean }>) => {
    const labelX = pageWidth - PAGE.marginX - 52
    const valueX = pageWidth - PAGE.marginX
    const panelHeight = rows.reduce((height, row) => height + (row.strong ? 8 : 6), 8)
    ensureSpace(panelHeight + 4)
    cursorY += 4

    rows.forEach((row) => {
      pdf.setFont('helvetica', row.strong ? 'bold' : 'normal')
      pdf.setFontSize(row.strong ? 11 : 8.3)
      setTextColor(pdf, row.strong ? getColors().brandDark : getColors().muted)
      pdf.text(fitText(row.label, 34), labelX, cursorY, { align: 'right' })
      setTextColor(pdf, row.strong ? getColors().brand : getColors().ink)
      pdf.text(fitText(row.value, 36), valueX, cursorY, { align: 'right' })
      cursorY += row.strong ? 7 : 5.3
    })
  }

  const footer = () => {
    setDrawColor(pdf, getColors().line)
    pdf.setLineWidth(0.2)
    pdf.line(PAGE.marginX, PAGE.footerY, pageWidth - PAGE.marginX, PAGE.footerY)
    pdf.setFont('helvetica', 'normal')
    pdf.setFontSize(7.6)
    setTextColor(pdf, getColors().muted)
    pdf.text('Representación de consulta. XML y CDR se descargan por separado cuando estan disponibles.', PAGE.marginX, PAGE.footerY + 5)
    pdf.text(String(pdf.getNumberOfPages()), pageWidth - PAGE.marginX, PAGE.footerY + 5, { align: 'right' })
  }

  return {
    detailTable,
    documentHeader,
    footer,
    infoPanel,
    sectionTitle,
    totalsPanel,
  }
}

export const useSubscriptionInvoicePdf = () => {
  const generateSubscriptionInvoicePdf = async (
    invoice: SubscriptionInvoicePdfPayload,
    filename?: string,
  ) => {
    const { jsPDF } = await import('jspdf')
    const pdf = new jsPDF({
      orientation: 'portrait',
      unit: 'mm',
      format: 'a4',
    }) as PdfInstance
    const layout = await createPdfLayout(pdf)

    const rows = invoice.items.length > 0
      ? invoice.items
      : [
          {
            description: `Suscripcion ${
              invoice.periodStart && invoice.periodEnd ? `${formatDate(invoice.periodStart)} al ${formatDate(invoice.periodEnd)}` : ''
            }`.trim(),
            quantity: 1,
            unitPrice: invoice.totalAmount,
            amount: invoice.totalAmount,
          },
        ]

    layout.documentHeader({
      title: 'Factura',
      subtitle: 'Representación de consulta del comprobante electrónico emitido por el sistema de ventas.',
      number: invoice.invoiceNumber,
      status: invoice.status,
    })

    layout.sectionTitle('Emisor')
    layout.infoPanel([
      { label: 'Razón social', value: invoice.issuer?.legalName || 'Emisor' },
      { label: 'RUC', value: invoice.issuer?.documentNumber || '-' },
      { label: 'Correo', value: invoice.issuer?.email || '-' },
      { label: 'Telefono', value: invoice.issuer?.phone || '-' },
    ])

    layout.sectionTitle('Factura y receptor')
    layout.infoPanel([
      { label: 'Factura', value: invoice.invoiceNumber },
      { label: 'Estado pago', value: invoice.status },
      { label: 'Estado SUNAT', value: invoice.electronicStatus },
      { label: 'Razón social', value: invoice.tenantName },
      { label: 'RUC', value: invoice.tenantDocumentNumber || '-' },
      { label: 'Emision', value: formatDate(invoice.issueDate) },
      { label: 'Vencimiento', value: formatDate(invoice.dueDate) },
      { label: 'Pagado', value: formatDateTime(invoice.paidAt) },
      {
        label: 'Periodo',
        value: invoice.periodStart && invoice.periodEnd
          ? `${formatDate(invoice.periodStart)} al ${formatDate(invoice.periodEnd)}`
          : '-',
      },
      { label: 'Aceptado SUNAT', value: formatDateTime(invoice.acceptedAt) },
    ])

    const taxRule = invoice.taxRuleSnapshot
    const taxRate = formatTaxRate(taxRule?.rate)
    layout.sectionTitle('Tratamiento tributario aplicado')
    layout.infoPanel([
      { label: 'Código', value: taxRule?.code || '-' },
      { label: 'Clasificación', value: taxRule?.classification || '-' },
      { label: 'Afectación SUNAT', value: taxRule?.taxAffectationCode || '-' },
      { label: 'Tasa', value: taxRate ? `${taxRate}%` : '-' },
      { label: 'Vigencia', value: taxRule?.validFrom || '-' },
      { label: 'Aprobación', value: taxRule?.approvalReference || '-' },
    ])

    layout.detailTable(rows, invoice.currency)
    layout.totalsPanel([
      { label: 'Subtotal', value: formatMoney(invoice.subtotalAmount, invoice.currency) },
      ...(invoice.discountAmount > 0
        ? [{ label: 'Descuento', value: formatMoney(invoice.discountAmount, invoice.currency) }]
        : []),
      { label: `IGV${taxRate ? ` (${taxRate}%)` : ''}`, value: formatMoney(invoice.taxAmount, invoice.currency) },
      { label: 'Total', value: formatMoney(invoice.totalAmount, invoice.currency), strong: true },
    ])

    const sunatMessage = invoice.sunatDescription || invoice.sunatNotes.join(' | ')

    if (sunatMessage || invoice.sunatResponseCode) {
      layout.sectionTitle('Respuesta SUNAT')
      layout.infoPanel(
        [
          { label: 'Código', value: invoice.sunatResponseCode || '-' },
          { label: 'Mensaje', value: sunatMessage || '-' },
        ],
        1,
      )
    }

    layout.footer()
    pdf.save(filename || `${invoice.invoiceNumber}.pdf`)
  }

  return {
    generateSubscriptionInvoicePdf,
  }
}
import {
  formatInstant,
  formatPlainDate,
  getApplicationTimeZone,
  parseInstant,
} from '~/utils/temporal'
