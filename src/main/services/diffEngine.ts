import type { ExtractedItem, FieldDiff, ItemDiff } from '../../shared/types'

function normalizeKey(item: ExtractedItem): string {
  return (item.id || item.name).trim().toLowerCase()
}

function serializeFeatures(features?: string[]): string {
  if (!features || features.length === 0) return ''
  return features.join(' | ')
}

function compareField(
  field: string,
  beforeVal: string | undefined,
  afterVal: string | undefined,
  diffs: FieldDiff[]
): void {
  const b = (beforeVal ?? '').trim()
  const a = (afterVal ?? '').trim()
  if (b !== a) {
    diffs.push({
      field,
      before: b || '(empty)',
      after: a || '(empty)'
    })
  }
}

export function computeItemDiffs(
  previousItems: ExtractedItem[],
  currentItems: ExtractedItem[]
): ItemDiff[] {
  const prevMap = new Map<string, ExtractedItem>()
  for (const item of previousItems) {
    prevMap.set(normalizeKey(item), item)
  }

  const currMap = new Map<string, ExtractedItem>()
  for (const item of currentItems) {
    currMap.set(normalizeKey(item), item)
  }

  const results: ItemDiff[] = []

  for (const curr of currentItems) {
    const key = normalizeKey(curr)
    const prev = prevMap.get(key)
    if (!prev) {
      const addedFields: FieldDiff[] = []
      if (curr.price) addedFields.push({ field: 'Price', after: curr.price })
      if (curr.stockStatus) addedFields.push({ field: 'Stock / Quota', after: curr.stockStatus })
      if (curr.category) addedFields.push({ field: 'Category', after: curr.category })
      if (curr.features && curr.features.length > 0) {
        addedFields.push({ field: 'Features', after: serializeFeatures(curr.features) })
      }
      results.push({
        itemId: curr.id,
        itemName: curr.name,
        changeType: 'added',
        fieldDiffs: addedFields
      })
      continue
    }

    const fieldDiffs: FieldDiff[] = []
    compareField('Name', prev.name, curr.name, fieldDiffs)
    compareField('Category', prev.category, curr.category, fieldDiffs)
    compareField('Price', prev.price, curr.price, fieldDiffs)
    compareField('Stock / Quota', prev.stockStatus, curr.stockStatus, fieldDiffs)
    compareField('Billing Cycle', prev.billingCycle, curr.billingCycle, fieldDiffs)
    compareField('Badge', prev.badge, curr.badge, fieldDiffs)
    compareField('Features', serializeFeatures(prev.features), serializeFeatures(curr.features), fieldDiffs)

    if (fieldDiffs.length > 0) {
      results.push({
        itemId: curr.id,
        itemName: curr.name,
        changeType: 'changed',
        fieldDiffs
      })
    }
  }

  for (const prev of previousItems) {
    const key = normalizeKey(prev)
    if (!currMap.has(key)) {
      const removedFields: FieldDiff[] = []
      if (prev.price) removedFields.push({ field: 'Price', before: prev.price })
      if (prev.stockStatus) removedFields.push({ field: 'Stock / Quota', before: prev.stockStatus })
      results.push({
        itemId: prev.id,
        itemName: prev.name,
        changeType: 'removed',
        fieldDiffs: removedFields
      })
    }
  }

  return results
}
