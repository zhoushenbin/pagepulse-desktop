import { describe, expect, it } from 'vitest'
import { computeItemDiffs } from '../src/main/services/diffEngine'
import type { ExtractedItem } from '../src/shared/types'

describe('computeItemDiffs', () => {
  it('detects added, changed, and removed items with field-level deltas', () => {
    const previous: ExtractedItem[] = [
      {
        id: 'tier-starter',
        name: 'Starter',
        price: '$19/mo',
        stockStatus: '3 seats',
        features: ['Core analytics']
      },
      {
        id: 'tier-pro',
        name: 'Pro',
        price: '$49/mo',
        stockStatus: '10 seats',
        features: ['Priority chat', 'Custom dashboards']
      },
      {
        id: 'tier-legacy',
        name: 'Legacy',
        price: '$29/mo',
        stockStatus: '5 seats'
      }
    ]

    const current: ExtractedItem[] = [
      {
        id: 'tier-starter',
        name: 'Starter',
        price: '$19/mo',
        stockStatus: '3 seats',
        features: ['Core analytics']
      },
      {
        id: 'tier-pro',
        name: 'Pro',
        price: '$69/mo',
        stockStatus: '15 seats',
        features: ['Priority chat', 'Custom dashboards', 'API Webhooks']
      },
      {
        id: 'tier-enterprise',
        name: 'Enterprise',
        price: '$249/mo',
        stockStatus: '100 seats'
      }
    ]

    const diffs = computeItemDiffs(previous, current)
    expect(diffs).toHaveLength(3)

    const changed = diffs.find((d) => d.itemId === 'tier-pro')
    expect(changed?.changeType).toBe('changed')
    expect(changed?.fieldDiffs).toEqual([
      { field: 'Price', before: '$49/mo', after: '$69/mo' },
      { field: 'Stock / Quota', before: '10 seats', after: '15 seats' },
      {
        field: 'Features',
        before: 'Priority chat | Custom dashboards',
        after: 'Priority chat | Custom dashboards | API Webhooks'
      }
    ])

    const added = diffs.find((d) => d.itemId === 'tier-enterprise')
    expect(added?.changeType).toBe('added')
    expect(added?.fieldDiffs[0]).toEqual({ field: 'Price', after: '$249/mo' })

    const removed = diffs.find((d) => d.itemId === 'tier-legacy')
    expect(removed?.changeType).toBe('removed')
    expect(removed?.fieldDiffs[0]).toEqual({ field: 'Price', before: '$29/mo' })
  })

  it('returns an empty array when snapshots are identical', () => {
    const items: ExtractedItem[] = [
      { id: 'sku-1', name: 'Widget', price: '$10', stockStatus: 'In Stock' }
    ]
    expect(computeItemDiffs(items, items)).toEqual([])
  })
})
