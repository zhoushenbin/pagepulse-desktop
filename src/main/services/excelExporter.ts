import fs from 'node:fs'
import path from 'node:path'
import ExcelJS from 'exceljs'
import type { MonitorConfig, SnapshotRecord } from '../../shared/types'

const FORMULA_TRIGGER_REGEX = /^[=+\-@\t\r]/

export function sanitizeSpreadsheetCell(value: unknown): string {
  if (value === null || value === undefined) return ''
  const str = String(value)
  if (str.length === 0) return ''
  if (FORMULA_TRIGGER_REGEX.test(str)) {
    return `'${str}`
  }
  return str
}

function escapeCsvField(value: unknown): string {
  const safe = sanitizeSpreadsheetCell(value)
  if (/[",\r\n]/.test(safe)) {
    return `"${safe.replace(/"/g, '""')}"`
  }
  return safe
}

export async function exportWorkbookToXlsx(
  outputPath: string,
  monitors: MonitorConfig[],
  snapshotsByMonitor: Record<string, SnapshotRecord[]>
): Promise<{ rowCount: number }> {
  const workbook = new ExcelJS.Workbook()
  workbook.creator = 'PagePulse Desktop'
  workbook.created = new Date()

  // Sheet 1: Executive Summary
  const summarySheet = workbook.addWorksheet('Executive Summary')
  summarySheet.columns = [
    { header: 'Monitor', key: 'monitor', width: 28 },
    { header: 'Impact', key: 'impact', width: 12 },
    { header: 'Executive Headline', key: 'headline', width: 52 },
    { header: 'Key Findings', key: 'bullets', width: 64 },
    { header: 'Recommended Actions', key: 'actions', width: 54 },
    { header: 'Latest Run', key: 'capturedAt', width: 24 }
  ]

  const headerStyle: Partial<ExcelJS.Style> = {
    font: { bold: true, color: { argb: 'FFFFFFFF' }, size: 11 },
    fill: { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF1E293B' } },
    alignment: { vertical: 'middle', horizontal: 'left' }
  }

  summarySheet.getRow(1).eachCell((cell) => {
    cell.style = headerStyle
  })
  summarySheet.getRow(1).height = 24
  summarySheet.views = [{ state: 'frozen', ySplit: 1 }]

  for (const monitor of monitors) {
    const snapshots = snapshotsByMonitor[monitor.id] ?? []
    const latest = snapshots.find((s) => s.status === 'success') ?? snapshots[0]
    const ai = latest?.aiSummary
    const row = summarySheet.addRow({
      monitor: sanitizeSpreadsheetCell(monitor.name),
      impact: sanitizeSpreadsheetCell(ai?.impact ?? 'LOW'),
      headline: sanitizeSpreadsheetCell(ai?.headline ?? 'No verified snapshot captured yet.'),
      bullets: sanitizeSpreadsheetCell((ai?.bullets ?? []).join('\n')),
      actions: sanitizeSpreadsheetCell((ai?.actionItems ?? []).join('\n')),
      capturedAt: sanitizeSpreadsheetCell(latest?.capturedAt ?? '')
    })
    row.alignment = { vertical: 'top', wrapText: true }

    const impactCell = row.getCell('impact')
    if (ai?.impact === 'HIGH') {
      impactCell.font = { bold: true, color: { argb: 'FFB91C1C' } }
    } else if (ai?.impact === 'MEDIUM') {
      impactCell.font = { bold: true, color: { argb: 'FFB45309' } }
    } else {
      impactCell.font = { bold: true, color: { argb: 'FF047857' } }
    }
  }

  // Sheet 2: Latest Extracted Items
  const itemsSheet = workbook.addWorksheet('Latest Extracted Items')
  itemsSheet.columns = [
    { header: 'Monitor', key: 'monitor', width: 26 },
    { header: 'Item ID', key: 'itemId', width: 16 },
    { header: 'Name', key: 'name', width: 32 },
    { header: 'Category', key: 'category', width: 16 },
    { header: 'Price', key: 'price', width: 14 },
    { header: 'Stock / Quota', key: 'stockStatus', width: 26 },
    { header: 'Features / Notes', key: 'features', width: 44 },
    { header: 'Strategy', key: 'strategy', width: 16 },
    { header: 'Latency (ms)', key: 'durationMs', width: 14 },
    { header: 'Captured At', key: 'capturedAt', width: 24 },
    { header: 'Source URL', key: 'sourceUrl', width: 40 }
  ]

  itemsSheet.getRow(1).eachCell((cell) => {
    cell.style = headerStyle
  })
  itemsSheet.getRow(1).height = 24
  itemsSheet.views = [{ state: 'frozen', ySplit: 1 }]
  itemsSheet.autoFilter = 'A1:K1'

  let itemRowCount = 0
  for (const monitor of monitors) {
    const snapshots = snapshotsByMonitor[monitor.id] ?? []
    const latest = snapshots.find((s) => s.status === 'success')
    if (!latest) continue

    for (const item of latest.items) {
      itemRowCount += 1
      const row = itemsSheet.addRow({
        monitor: sanitizeSpreadsheetCell(monitor.name),
        itemId: sanitizeSpreadsheetCell(item.id),
        name: sanitizeSpreadsheetCell(item.name),
        category: sanitizeSpreadsheetCell(item.category ?? ''),
        price: sanitizeSpreadsheetCell(item.price ?? ''),
        stockStatus: sanitizeSpreadsheetCell(item.stockStatus ?? ''),
        features: sanitizeSpreadsheetCell((item.features ?? []).join(', ')),
        strategy: sanitizeSpreadsheetCell(latest.strategy),
        durationMs: latest.durationMs,
        capturedAt: sanitizeSpreadsheetCell(latest.capturedAt),
        sourceUrl: sanitizeSpreadsheetCell(item.url || latest.sourceUrl)
      })
      const targetUrl = item.url || latest.sourceUrl
      if (targetUrl.startsWith('http://') || targetUrl.startsWith('https://')) {
        const urlCell = row.getCell('sourceUrl')
        urlCell.value = {
          text: sanitizeSpreadsheetCell(targetUrl),
          hyperlink: targetUrl
        }
        urlCell.font = { color: { argb: 'FF2563EB' }, underline: true }
      }
    }
  }

  // Sheet 3: Change Diff Log
  const diffSheet = workbook.addWorksheet('Change Diff Log')
  diffSheet.columns = [
    { header: 'Monitor', key: 'monitor', width: 26 },
    { header: 'Change Type', key: 'changeType', width: 14 },
    { header: 'Item Name', key: 'itemName', width: 30 },
    { header: 'Field', key: 'field', width: 18 },
    { header: 'Before', key: 'before', width: 30 },
    { header: 'After', key: 'after', width: 30 },
    { header: 'Detected At', key: 'detectedAt', width: 24 }
  ]

  diffSheet.getRow(1).eachCell((cell) => {
    cell.style = headerStyle
  })
  diffSheet.getRow(1).height = 24
  diffSheet.views = [{ state: 'frozen', ySplit: 1 }]
  diffSheet.autoFilter = 'A1:G1'

  for (const monitor of monitors) {
    const snapshots = snapshotsByMonitor[monitor.id] ?? []
    const latest = snapshots.find((s) => s.status === 'success')
    if (!latest?.diffFromPrevious) continue

    for (const diff of latest.diffFromPrevious) {
      const fields =
        diff.fieldDiffs.length > 0
          ? diff.fieldDiffs
          : [{ field: 'Record', before: diff.changeType === 'removed' ? diff.itemName : '', after: diff.changeType === 'added' ? diff.itemName : '' }]

      for (const fd of fields) {
        const row = diffSheet.addRow({
          monitor: sanitizeSpreadsheetCell(monitor.name),
          changeType: sanitizeSpreadsheetCell(diff.changeType.toUpperCase()),
          itemName: sanitizeSpreadsheetCell(diff.itemName),
          field: sanitizeSpreadsheetCell(fd.field),
          before: sanitizeSpreadsheetCell(fd.before ?? ''),
          after: sanitizeSpreadsheetCell(fd.after ?? ''),
          detectedAt: sanitizeSpreadsheetCell(latest.capturedAt)
        })
        const badgeCell = row.getCell('changeType')
        if (diff.changeType === 'added') {
          badgeCell.font = { bold: true, color: { argb: 'FF047857' } }
        } else if (diff.changeType === 'changed') {
          badgeCell.font = { bold: true, color: { argb: 'FFB45309' } }
        } else {
          badgeCell.font = { bold: true, color: { argb: 'FFB91C1C' } }
        }
      }
    }
  }

  fs.mkdirSync(path.dirname(outputPath), { recursive: true })
  await workbook.xlsx.writeFile(outputPath)
  return { rowCount: itemRowCount }
}

export function exportItemsToCsv(
  outputPath: string,
  monitors: MonitorConfig[],
  snapshotsByMonitor: Record<string, SnapshotRecord[]>
): { rowCount: number } {
  const headers = [
    'Monitor',
    'Item ID',
    'Name',
    'Category',
    'Price',
    'Stock / Quota',
    'Features',
    'Strategy',
    'Latency (ms)',
    'Captured At',
    'Source URL'
  ]

  const lines: string[] = [headers.map(escapeCsvField).join(',')]
  let rowCount = 0

  for (const monitor of monitors) {
    const snapshots = snapshotsByMonitor[monitor.id] ?? []
    const latest = snapshots.find((s) => s.status === 'success')
    if (!latest) continue

    for (const item of latest.items) {
      rowCount += 1
      lines.push(
        [
          monitor.name,
          item.id,
          item.name,
          item.category ?? '',
          item.price ?? '',
          item.stockStatus ?? '',
          (item.features ?? []).join('; '),
          latest.strategy,
          latest.durationMs,
          latest.capturedAt,
          item.url || latest.sourceUrl
        ]
          .map(escapeCsvField)
          .join(',')
      )
    }
  }

  fs.mkdirSync(path.dirname(outputPath), { recursive: true })
  fs.writeFileSync(outputPath, lines.join('\r\n'), 'utf8')
  return { rowCount }
}
