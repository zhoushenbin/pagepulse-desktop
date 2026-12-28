import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import ExcelJS from 'exceljs'
import { afterEach, describe, expect, it } from 'vitest'
import {
  exportItemsToCsv,
  exportWorkbookToXlsx,
  sanitizeSpreadsheetCell
} from '../src/main/services/excelExporter'
import type { MonitorConfig, SnapshotRecord } from '../src/shared/types'

const tempFiles: string[] = []

afterEach(() => {
  for (const file of tempFiles.splice(0, tempFiles.length)) {
    if (fs.existsSync(file)) {
      fs.rmSync(file, { force: true })
    }
  }
})

describe('excelExporter', () => {
  it('neutralizes spreadsheet formula injection prefixes', () => {
    expect(sanitizeSpreadsheetCell('=CMD|"/C calc"!A0')).toBe('\'=CMD|"/C calc"!A0')
    expect(sanitizeSpreadsheetCell('+1+1')).toBe("'+1+1")
    expect(sanitizeSpreadsheetCell('-2+3')).toBe("'-2+3")
    expect(sanitizeSpreadsheetCell('@SUM(A1:A2)')).toBe("'@SUM(A1:A2)")
    expect(sanitizeSpreadsheetCell('Normal Product')).toBe('Normal Product')
  })

  it('writes a readable 3-sheet styled XLSX workbook and CSV file', async () => {
    const tmpDir = os.tmpdir()
    const xlsxPath = path.join(tmpDir, `pagepulse-test-${Date.now()}.xlsx`)
    const csvPath = path.join(tmpDir, `pagepulse-test-${Date.now()}.csv`)
    tempFiles.push(xlsxPath, csvPath)

    const monitors: MonitorConfig[] = [
      {
        id: 'mon-1',
        name: 'CloudMetrics Pro Pricing',
        url: 'https://example.com/pricing',
        kind: 'custom',
        createdAt: '2026-12-28T00:00:00.000Z',
        status: 'success'
      }
    ]

    const snapshots: Record<string, SnapshotRecord[]> = {
      'mon-1': [
        {
          id: 'snap-1',
          monitorId: 'mon-1',
          capturedAt: '2026-12-28T01:00:00.000Z',
          durationMs: 312,
          strategy: 'network-json',
          status: 'success',
          sourceUrl: 'https://example.com/pricing',
          items: [
            {
              id: 'tier-pro',
              name: '=HYPERLINK("http://evil.test","Pro")',
              category: 'SaaS Tier',
              price: '$69/mo',
              stockStatus: '15 seats',
              features: ['Priority chat', 'API Webhooks']
            }
          ],
          diffFromPrevious: [
            {
              itemId: 'tier-pro',
              itemName: 'Pro',
              changeType: 'changed',
              fieldDiffs: [{ field: 'Price', before: '$49/mo', after: '$69/mo' }]
            }
          ],
          aiSummary: {
            headline: 'HIGH impact alert on CloudMetrics Pro Pricing',
            impact: 'HIGH',
            bullets: ['Pro tier price moved $49/mo -> $69/mo (+40.8%).'],
            actionItems: ['Update pricing battlecards.'],
            generatedAt: '2026-12-28T01:00:00.000Z',
            stats: { added: 0, changed: 1, removed: 0, totalFieldsChanged: 1 }
          }
        }
      ]
    }

    const xlsxRes = await exportWorkbookToXlsx(xlsxPath, monitors, snapshots)
    expect(xlsxRes.rowCount).toBe(1)
    expect(fs.existsSync(xlsxPath)).toBe(true)

    const workbook = new ExcelJS.Workbook()
    await workbook.xlsx.readFile(xlsxPath)
    expect(workbook.worksheets.map((ws) => ws.name)).toEqual([
      'Executive Summary',
      'Latest Extracted Items',
      'Change Diff Log'
    ])

    const itemsSheet = workbook.getWorksheet('Latest Extracted Items')!
    expect(itemsSheet.getRow(2).getCell(3).value).toBe('\'=HYPERLINK("http://evil.test","Pro")')

    const csvRes = exportItemsToCsv(csvPath, monitors, snapshots)
    expect(csvRes.rowCount).toBe(1)
    const csvContent = fs.readFileSync(csvPath, 'utf8')
    expect(csvContent).toContain("'=HYPERLINK")
  })
})
