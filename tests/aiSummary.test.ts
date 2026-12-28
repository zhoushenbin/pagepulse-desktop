import { describe, expect, it } from 'vitest'
import { buildAiChangeSummary } from '../src/main/services/aiSummary'
import type { ExtractedItem, ItemDiff, MonitorConfig } from '../src/shared/types'

const sampleMonitor: MonitorConfig = {
  id: 'mon-1',
  name: 'CloudMetrics Pro Pricing',
  url: 'http://127.0.0.1:4000/pricing',
  kind: 'sandbox-pricing',
  createdAt: '2026-12-28T00:00:00.000Z',
  status: 'success'
}

const sampleItems: ExtractedItem[] = [
  { id: 'tier-pro', name: 'Pro', price: '$69/mo', stockStatus: '15 seats' }
]

describe('buildAiChangeSummary', () => {
  it('returns LOW impact baseline briefing on initial capture', () => {
    const summary = buildAiChangeSummary(sampleMonitor, [], sampleItems, true)
    expect(summary.impact).toBe('LOW')
    expect(summary.headline).toContain('Baseline established')
    expect(summary.bullets.length).toBeGreaterThanOrEqual(2)
  })

  it('flags HIGH impact when a >=10% price change or stockout occurs', () => {
    const diffs: ItemDiff[] = [
      {
        itemId: 'tier-pro',
        itemName: 'Pro',
        changeType: 'changed',
        fieldDiffs: [
          { field: 'Price', before: '$49/mo', after: '$69/mo' },
          { field: 'Stock / Quota', before: '10 seats', after: '15 seats' }
        ]
      }
    ]
    const summary = buildAiChangeSummary(sampleMonitor, diffs, sampleItems, false)
    expect(summary.impact).toBe('HIGH')
    expect(summary.stats.changed).toBe(1)
    expect(summary.stats.totalFieldsChanged).toBe(2)
    expect(summary.bullets[0]).toContain('+40.8%')
    expect(summary.actionItems.length).toBeGreaterThan(0)
  })

  it('returns MEDIUM impact for single non-stockout minor change', () => {
    const diffs: ItemDiff[] = [
      {
        itemId: 'sku-105',
        itemName: 'Aurora Flask',
        changeType: 'added',
        fieldDiffs: [{ field: 'Price', after: '$54.00' }]
      }
    ]
    const summary = buildAiChangeSummary(sampleMonitor, diffs, sampleItems, false)
    expect(summary.impact).toBe('MEDIUM')
    expect(summary.stats.added).toBe(1)
  })
})
