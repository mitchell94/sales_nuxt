import type { BusinessProfile } from '~/types/business'
import { getPdfBrandTheme, getThemeCssRgb } from '~/utils/pdfBrand'

type InvoicePdfItem = {
  concept: string
  quantity: number
  unitPrice: number
  subtotalAmount?: number
  lineTotal: number
  taxAmount?: number
  taxAffectationCode?: string | null
}

type InvoicePdfPayload = {
  recipientName: string
  recipientDocumentNumber?: string | null
  documentType?: string | null
  documentKind?: string | null
  code: string
  dateLabel: string
  subtotalAmount?: number
  taxAmount?: number
  totalAmount: number
  fiscalEmitter?: { legalName: string; documentNumber: string; fiscalAddress?: { addressLine1?: string | null } | null } | null
  paymentDescription: string | null
  invoiceItems: InvoicePdfItem[]
}

export type InvoicePdfFormat = 'ticket' | 'a4'

let businessCache: BusinessProfile | null = null
let businessRequest: Promise<BusinessProfile | null> | null = null

const TICKET_WIDTH_MM = 80
const A4_WIDTH_MM = 210
const A4_HEIGHT_MM = 297
const PAGE_PADDING_X = 6
const PAGE_PADDING_Y = 8

const sanitizeFilename = (value: string) =>
  value
    .trim()
    .toLowerCase()
    .replace(/\s+/g, '-')
    .replace(/[^a-z0-9-_]/g, '')

const asMoney = (value: number) => `S/ ${Number(value || 0).toFixed(2)}`

const ensureBusiness = async (getBusiness: () => Promise<{ success: boolean; business: BusinessProfile }>) => {
  if (businessCache) return businessCache

  if (!businessRequest) {
    businessRequest = getBusiness()
      .then((response) => {
        businessCache = response.success ? response.business : null
        return businessCache
      })
      .finally(() => {
        businessRequest = null
      })
  }

  return businessRequest
}

const buildInvoiceDescription = (invoice: InvoicePdfPayload) => invoice.paymentDescription || 'Venta registrada'

const buildFooterMessage = (invoice: InvoicePdfPayload) => {
  const documentType = invoice.documentType || invoice.documentKind || ''

  if (['01', 'electronic_invoice'].includes(documentType)) {
    return 'Gracias por su pago\nRepresentación impresa de la factura electrónica emitida.'
  }

  if (['03', 'electronic_receipt'].includes(documentType)) {
    return 'Gracias por su pago\nRepresentación impresa de la boleta de venta electrónica emitida.'
  }

  return 'Gracias por su pago\nDocumento emitido con fines de control interno.'
}

const isElectronicDocument = (invoice: InvoicePdfPayload) =>
  ['01', '03', 'electronic_invoice', 'electronic_receipt'].includes(
    invoice.documentType || invoice.documentKind || '',
  )

const getFiscalOperationTotals = (items: InvoicePdfItem[]) => {
  const totals = { gravada: 0, exonerada: 0, inafecta: 0 }

  for (const item of items) {
    const code = item.taxAffectationCode
    const amount = Number(
      item.subtotalAmount ??
        (code === '10' ? Number(item.lineTotal || 0) - Number(item.taxAmount || 0) : item.lineTotal),
    )
    if (!Number.isFinite(amount)) continue
    if (code === '10') totals.gravada += amount
    if (code === '20') totals.exonerada += amount
    if (code === '30') totals.inafecta += amount
  }

  return {
    gravada: Number(totals.gravada.toFixed(2)),
    exonerada: Number(totals.exonerada.toFixed(2)),
    inafecta: Number(totals.inafecta.toFixed(2)),
  }
}

export const useInvoicePdf = () => {
  const { getBusinessProfile } = useBusinessProfile()
  const { loadBusinessLogo } = useBusinessLogoPdf()

  const generateInvoicePdf = async (
    invoice: InvoicePdfPayload,
    filename?: string,
    options: { business?: BusinessProfile | null; format?: InvoicePdfFormat } = {},
  ) => {
    const format = options.format || 'ticket'
    const isA4 = format === 'a4'
    const pageWidth = isA4 ? A4_WIDTH_MM : TICKET_WIDTH_MM
    const pageHeight = isA4 ? A4_HEIGHT_MM : 240
    const paddingX = isA4 ? 18 : PAGE_PADDING_X
    const paddingY = isA4 ? 16 : PAGE_PADDING_Y
    const columnPositions = isA4
      ? { quantity: 130, unitPrice: 164, total: pageWidth - paddingX }
      : { quantity: 45, unitPrice: 60, total: 74 }
    const conceptWidth = isA4 ? 108 : 36
    const fontScale = isA4 ? 1.2 : 1
    const business = options.business !== undefined ? options.business : await ensureBusiness(getBusinessProfile)
    const logoAsset = await loadBusinessLogo(business)
    const pdfBrandTheme = getPdfBrandTheme(business?.brandColor)
    const semanticColors = {
      ink: getThemeCssRgb('--color-dark'),
      muted: getThemeCssRgb('--color-text-muted'),
      border: getThemeCssRgb('--color-border'),
    }
    const { jsPDF } = await import('jspdf')

    const estimatePdf = new jsPDF({
      orientation: 'portrait',
      unit: 'mm',
      format: [pageWidth, pageHeight],
    })

    const contentWidth = pageWidth - paddingX * 2
    const description = buildInvoiceDescription(invoice)
    const detailRows = invoice.invoiceItems.length > 0
      ? invoice.invoiceItems
      : [
          {
            concept: description || 'Pago',
            quantity: 1,
            unitPrice: invoice.totalAmount,
            lineTotal: invoice.totalAmount,
          },
        ]
    const showFiscalOperations = isElectronicDocument(invoice)
    const fiscalOperationTotals = getFiscalOperationTotals(detailRows)

    const drawDocument = (pdf: InstanceType<typeof jsPDF>) => {
      let cursorY = paddingY

      const writeCentered = (text: string, size: number, style: 'normal' | 'bold' = 'normal') => {
        pdf.setFont('helvetica', style)
        pdf.setFontSize(size * fontScale)
        pdf.setTextColor(...semanticColors.ink)
        const width = pdf.getTextWidth(text)
        pdf.text(text, (pageWidth - width) / 2, cursorY)
      }

      const writePair = (label: string, value: string, options?: { muted?: boolean; strong?: boolean }) => {
        pdf.setFont('helvetica', options?.strong ? 'bold' : 'normal')
        pdf.setFontSize(9 * fontScale)
        pdf.setTextColor(...(options?.muted ? semanticColors.muted : semanticColors.ink))
        pdf.text(label, paddingX, cursorY)
        const valueWidth = pdf.getTextWidth(value)
        pdf.text(value, pageWidth - paddingX - valueWidth, cursorY)
        pdf.setTextColor(...semanticColors.ink)
        cursorY += 4.6
      }

      const drawDivider = (strong = false) => {
        const color = strong ? semanticColors.ink : semanticColors.muted
        pdf.setDrawColor(color[0], color[1], color[2])
        pdf.setLineWidth(strong ? 0.55 : 0.2)
        pdf.line(paddingX, cursorY, pageWidth - paddingX, cursorY)
        cursorY += strong ? 5 : 4
      }

      const writeWrappedBlock = (label: string, value: string) => {
        pdf.setFont('helvetica', 'normal')
        pdf.setFontSize(9 * fontScale)
        pdf.setTextColor(...semanticColors.muted)
        pdf.text(label, paddingX, cursorY)

        const lines = pdf.splitTextToSize(value, contentWidth * 0.62) as string[]
        pdf.setTextColor(...semanticColors.ink)
        pdf.setFont('helvetica', 'normal')
        pdf.text(lines, paddingX + (isA4 ? 30 : 20), cursorY)
        cursorY += Math.max(4.6, lines.length * 3.9)
      }

      if (logoAsset) {
        try {
          const maxLogoWidth = isA4 ? 64 : 32
          const maxLogoHeight = isA4 ? 34 : 22
          const logoRatio = logoAsset.width / logoAsset.height
          const drawWidth = Math.min(maxLogoWidth, maxLogoHeight * logoRatio)
          const drawHeight = Math.min(maxLogoHeight, drawWidth / logoRatio)

          pdf.addImage(
            logoAsset.dataUrl,
            logoAsset.format,
            (pageWidth - drawWidth) / 2,
            cursorY,
            drawWidth,
            drawHeight,
            undefined,
            'FAST',
          )
          cursorY += drawHeight + 4
        } catch {
          // If the asset is not supported by jsPDF, continue without blocking the ticket.
        }
      }

      writeCentered(invoice.fiscalEmitter?.legalName || business?.businessName || 'Emisor', isA4 ? 18 : 14, 'bold')
      cursorY += 4

      pdf.setFont('helvetica', 'normal')
      pdf.setFontSize(8 * fontScale)
      pdf.setTextColor(...semanticColors.muted)
      const businessMeta = [
        invoice.fiscalEmitter?.documentNumber ? `RUC: ${invoice.fiscalEmitter.documentNumber}` : (business?.ruc ? `RUC: ${business.ruc}` : null),
        invoice.fiscalEmitter?.fiscalAddress?.addressLine1 || business?.address || null,
        business?.phone ? `Tel: ${business.phone}` : null,
      ].filter(Boolean)

      for (const line of businessMeta) {
        const width = pdf.getTextWidth(line as string)
        pdf.text(line as string, (pageWidth - width) / 2, cursorY)
        cursorY += 3.5
      }

      pdf.setTextColor(...semanticColors.ink)
      drawDivider(true)

      writeCentered('Comprobante de pago', isA4 ? 13 : 10, 'bold')
      cursorY += 4
      writeCentered(invoice.code.replace(/\s+/g, ''), isA4 ? 16 : 12, 'bold')
      cursorY += 4

      drawDivider()
      writePair('Fecha', invoice.dateLabel, { muted: true })
      writeWrappedBlock('Receptor', invoice.recipientName)

      if (invoice.recipientDocumentNumber) {
        writePair('Documento', invoice.recipientDocumentNumber)
      }

      cursorY += 2
      pdf.setFont('helvetica', 'bold')
      pdf.setFontSize(8.5 * fontScale)
      pdf.setTextColor(...semanticColors.muted)
      pdf.text('DETALLE DEL COMPROBANTE', paddingX, cursorY)
      cursorY += 4.5

      pdf.setFont('helvetica', 'bold')
      pdf.setFontSize(7.9 * fontScale)
      pdf.setTextColor(...semanticColors.ink)
      pdf.text('Concepto', paddingX, cursorY)
      pdf.text('Cant.', columnPositions.quantity, cursorY, { align: 'center' })
      pdf.text('P.U.', columnPositions.unitPrice, cursorY, { align: 'right' })
      pdf.text('Total', columnPositions.total, cursorY, { align: 'right' })
      cursorY += 2
      drawDivider()

      pdf.setFont('helvetica', 'normal')
      pdf.setFontSize(8 * fontScale)

      for (const item of detailRows) {
        const conceptLines = pdf.splitTextToSize(item.concept, conceptWidth) as string[]
        const rowHeight = Math.max(5, conceptLines.length * 3.4)
        pdf.setFont('helvetica', 'bold')
        pdf.text(conceptLines, paddingX, cursorY)
        pdf.setFont('helvetica', 'normal')
        pdf.text(String(item.quantity), columnPositions.quantity, cursorY, { align: 'center' })
        pdf.text(asMoney(item.unitPrice), columnPositions.unitPrice, cursorY, { align: 'right' })
        pdf.text(asMoney(item.lineTotal), columnPositions.total, cursorY, { align: 'right' })
        cursorY += rowHeight
        pdf.setDrawColor(...semanticColors.border)
        pdf.setLineWidth(0.15)
        pdf.line(paddingX, cursorY - 1.1, pageWidth - paddingX, cursorY - 1.1)
        cursorY += 1.6
      }

      drawDivider()
      if (showFiscalOperations) {
        writePair('Operación gravada', asMoney(fiscalOperationTotals.gravada))
        writePair('Operación exonerada', asMoney(fiscalOperationTotals.exonerada))
        writePair('Operación inafecta', asMoney(fiscalOperationTotals.inafecta))
        writePair('IGV', asMoney(invoice.taxAmount || 0))
      }

      writePair('Monto pagado', asMoney(invoice.totalAmount), { strong: true })

      cursorY += 0.5
      pdf.setFont('helvetica', 'bold')
      pdf.setFontSize(11.3 * fontScale)
      pdf.text(isA4 ? 'Total' : 'Total ticket', paddingX, cursorY)
      pdf.text(asMoney(invoice.totalAmount), pageWidth - paddingX, cursorY, { align: 'right' })
      cursorY += 6

      drawDivider(true)
      pdf.setFont('helvetica', 'normal')
      pdf.setFontSize(7.5 * fontScale)
      pdf.setTextColor(...semanticColors.muted)
      const footer = pdf.splitTextToSize(
        buildFooterMessage(invoice),
        contentWidth,
      ) as string[]
      pdf.text(footer, paddingX, cursorY)
      cursorY += footer.length * 3.1

      return cursorY + paddingY - 1
    }

    const drawA4Document = (pdf: InstanceType<typeof jsPDF>) => {
      const width = A4_WIDTH_MM
      const margin = 16
      const contentWidth = width - margin * 2
      const brandTheme = pdfBrandTheme
      const colors = {
        brandDark: brandTheme.primaryDark,
        brand: brandTheme.primary,
        accent: brandTheme.accent,
        ink: semanticColors.ink,
        muted: semanticColors.muted,
        line: getThemeCssRgb('--color-border'),
        panel: getThemeCssRgb('--color-surface-muted'),
        white: getThemeCssRgb('--color-surface'),
      }
      let cursorY = 16

      const setTextColor = (color: readonly [number, number, number]) =>
        pdf.setTextColor(color[0], color[1], color[2])
      const setFillColor = (color: readonly [number, number, number]) =>
        pdf.setFillColor(color[0], color[1], color[2])
      const setDrawColor = (color: readonly [number, number, number]) =>
        pdf.setDrawColor(color[0], color[1], color[2])
      const splitText = (value: string, maxWidth: number, maxLines?: number) => {
        const lines = pdf.splitTextToSize(value || '-', maxWidth) as string[]
        if (!maxLines || lines.length <= maxLines) return lines
        const clipped = lines.slice(0, maxLines - 1)
        const lastLine = lines[maxLines - 1] || ''
        return [...clipped, `${lastLine.slice(0, 60)}...`]
      }
      const drawContinuationHeader = () => {
        setFillColor(colors.brandDark)
        pdf.rect(0, 0, width, 10, 'F')
        pdf.setFont('helvetica', 'bold')
        pdf.setFontSize(8)
        setTextColor(colors.white)
        pdf.text(`Comprobante ${invoice.code.replace(/\s+/g, '')} · continuación`, margin, 6.5)
        cursorY = 18
      }
      const ensureSpace = (height: number) => {
        if (cursorY + height <= 268) return
        pdf.addPage()
        drawContinuationHeader()
      }
      const sectionTitle = (title: string, requiredHeight = 18) => {
        ensureSpace(requiredHeight)
        pdf.setFont('helvetica', 'bold')
        pdf.setFontSize(10)
        setTextColor(colors.brandDark)
        pdf.text(title, margin, cursorY)
        setFillColor(colors.accent)
        pdf.rect(margin, cursorY + 2.5, contentWidth, 0.5, 'F')
        cursorY += 8
      }
      const drawHeader = () => {
        setFillColor(colors.brandDark)
        pdf.rect(0, 0, width, 44, 'F')
        setFillColor(colors.brand)
        pdf.rect(0, 39, width, 5, 'F')
        setFillColor(colors.accent)
        pdf.rect(0, 39, 86, 5, 'F')

        if (logoAsset) {
          const ratio = logoAsset.width / logoAsset.height
          const logoWidth = Math.min(58, 28 * ratio)
          const logoHeight = Math.min(28, logoWidth / ratio)
          pdf.addImage(logoAsset.dataUrl, logoAsset.format, margin, 8, logoWidth, logoHeight, undefined, 'FAST')
        } else {
          pdf.setFont('helvetica', 'bold')
          pdf.setFontSize(15)
          setTextColor(colors.white)
          pdf.text(business?.businessName || 'Sistema de ventas', margin, 22)
        }

        const documentType = invoice.documentType || invoice.documentKind || ''
        const title = documentType === '01'
          ? 'FACTURA ELECTRÓNICA'
          : documentType === '03'
            ? 'BOLETA ELECTRÓNICA'
            : 'COMPROBANTE DE PAGO'
        setFillColor(colors.white)
        pdf.roundedRect(width - margin - 76, 7, 76, 29, 3, 3, 'F')
        pdf.setFont('helvetica', 'bold')
        pdf.setFontSize(10)
        setTextColor(colors.brandDark)
        pdf.text(title, width - margin - 38, 16, { align: 'center' })
        pdf.setFontSize(12)
        pdf.text(invoice.code.replace(/\s+/g, ''), width - margin - 38, 24, { align: 'center' })
        cursorY = 54
      }
      const drawPartiesPanel = () => {
        const gap = 10
        const columnWidth = (contentWidth - gap) / 2
        const leftX = margin + 5
        const rightX = leftX + columnWidth + gap
        const leftItems = [
          { label: 'Emisor', value: invoice.fiscalEmitter?.legalName || business?.businessName || 'Emisor' },
          { label: 'RUC', value: invoice.fiscalEmitter?.documentNumber || business?.ruc || '-' },
          { label: 'Dirección', value: invoice.fiscalEmitter?.fiscalAddress?.addressLine1 || business?.address || '-' },
          { label: 'Teléfono', value: business?.phone || '-' },
        ]
        const rightItems = [
          { label: 'Receptor', value: invoice.recipientName },
          { label: 'Documento', value: invoice.recipientDocumentNumber || '-' },
          { label: 'Fecha de emisión', value: invoice.dateLabel },
        ]
        const rowHeight = 11
        const panelHeight = rowHeight * rightItems.length + 7
        sectionTitle('Emisor y receptor', panelHeight + 15)
        setFillColor(colors.panel)
        setDrawColor(colors.line)
        pdf.roundedRect(margin, cursorY, contentWidth, panelHeight, 2.5, 2.5, 'FD')
        const columns = [leftItems, rightItems]
        columns.forEach((items, column) => {
          const x = column === 0 ? leftX : rightX
          items.forEach((item, index) => {
            const y = cursorY + 7 + index * rowHeight
            pdf.setFont('helvetica', 'bold')
            pdf.setFontSize(7)
            setTextColor(colors.muted)
            pdf.text(item.label.toUpperCase(), x, y)
            pdf.setFont('helvetica', 'normal')
            pdf.setFontSize(8.2)
            setTextColor(colors.ink)
            pdf.text(splitText(item.value, columnWidth - 6, 2), x, y + 4)
          })
        })
        cursorY += panelHeight + 7
      }
      const drawTable = (title: string, rows: InvoicePdfItem[]) => {
        if (rows.length === 0) return
        sectionTitle(title, 18)
        const rowX = margin
        const descriptionX = rowX + 5
        const quantityX = width - margin - 68
        const unitPriceX = width - margin - 34
        const totalX = width - margin - 5
        const descriptionWidth = quantityX - descriptionX - 10
        const drawTableHeader = () => {
          setFillColor(colors.brandDark)
          pdf.roundedRect(rowX, cursorY, contentWidth, 8, 1.5, 1.5, 'F')
          pdf.setFont('helvetica', 'bold')
          pdf.setFontSize(8)
          setTextColor(colors.white)
          pdf.text('Concepto', descriptionX, cursorY + 5.2)
          pdf.text('Cant.', quantityX, cursorY + 5.2, { align: 'right' })
          pdf.text('P.U.', unitPriceX, cursorY + 5.2, { align: 'right' })
          pdf.text('Importe', totalX, cursorY + 5.2, { align: 'right' })
          cursorY += 10
        }
        drawTableHeader()
        rows.forEach((item, index) => {
          const lines = splitText(item.concept, descriptionWidth, 4)
          const rowHeight = Math.max(9, lines.length * 4 + 3)
          if (cursorY + rowHeight > 268) {
            pdf.addPage()
            drawContinuationHeader()
            sectionTitle(`${title} (continuación)`)
            drawTableHeader()
          }
          pdf.setFont('helvetica', 'normal')
          pdf.setFontSize(8.5)
          setTextColor(colors.ink)
          pdf.text(lines, descriptionX, cursorY + 1)
          pdf.text(String(item.quantity), quantityX, cursorY + 1, { align: 'right' })
          pdf.text(asMoney(item.unitPrice), unitPriceX, cursorY + 1, { align: 'right' })
          pdf.text(asMoney(item.lineTotal), totalX, cursorY + 1, { align: 'right' })
          cursorY += rowHeight
        })
        cursorY += 6
      }

      drawHeader()
      drawPartiesPanel()
      drawTable('Detalle del comprobante', detailRows)

      const operationTotals = getFiscalOperationTotals(detailRows)
      const totals = [
        ...(showFiscalOperations
          ? [
              ['Operación gravada', asMoney(operationTotals.gravada)],
              ['Operación exonerada', asMoney(operationTotals.exonerada)],
              ['Operación inafecta', asMoney(operationTotals.inafecta)],
              ['IGV', asMoney(invoice.taxAmount || 0)],
            ]
          : []),
        ['Monto pagado', asMoney(invoice.totalAmount)],
      ].filter((item): item is [string, string] => item[1] !== null)
      const totalsHeight = totals.reduce(
        (height, _item, index) => height + (index === totals.length - 2 ? 8 : 5.8),
        0,
      )
      sectionTitle('Resumen de importes', totalsHeight + 8)
      totals.forEach(([label, value], index) => {
        pdf.setFont('helvetica', index === totals.length - 2 ? 'bold' : 'normal')
        pdf.setFontSize(index === totals.length - 2 ? 10.5 : 8.8)
        setTextColor(index === totals.length - 2 ? colors.brand : colors.muted)
        pdf.text(label, width - margin - 58, cursorY, { align: 'right' })
        setTextColor(index === totals.length - 2 ? colors.brandDark : colors.ink)
        pdf.text(value, width - margin, cursorY, { align: 'right' })
        cursorY += index === totals.length - 2 ? 8 : 5.8
      })
      const pages = pdf.getNumberOfPages()
      for (let page = 1; page <= pages; page += 1) {
        pdf.setPage(page)
        setDrawColor(colors.line)
        pdf.setLineWidth(0.2)
        pdf.line(margin, 282, width - margin, 282)
        pdf.setFont('helvetica', 'normal')
        pdf.setFontSize(7.5)
        setTextColor(colors.muted)
        pdf.text('Representación impresa del comprobante. XML y CDR se descargan por separado cuando están disponibles.', margin, 287)
        pdf.text(`${page}/${pages}`, width - margin, 287, { align: 'right' })
      }
    }

    if (isA4) {
      const finalPdf = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' })
      drawA4Document(finalPdf as InstanceType<typeof jsPDF>)
      finalPdf.save(filename || `${sanitizeFilename(invoice.code)}-A4.pdf`)
      return
    }

    const estimatedHeight = drawDocument(estimatePdf)
    const finalPdf = new jsPDF({
      orientation: 'portrait',
      unit: 'mm',
      format: isA4 ? [A4_WIDTH_MM, A4_HEIGHT_MM] : [TICKET_WIDTH_MM, Math.max(estimatedHeight, 90)],
    })

    drawDocument(finalPdf as InstanceType<typeof jsPDF>)
    finalPdf.save(filename || `${sanitizeFilename(invoice.code)}.pdf`)
  }

  return {
    generateInvoicePdf,
  }
}
