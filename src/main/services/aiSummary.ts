import type { AiSummary, ExtractedItem, ImpactLevel, ItemDiff, MonitorConfig } from '../../shared/types'

function parseNumericPrice(raw?: string): number | null {
  if (!raw) return null
  const match = raw.replace(/,/g, '').match(/(\d+(?:\.\d+)?)/)
  return match ? Number(match[1]) : null
}

export function buildAiChangeSummary(
  monitor: MonitorConfig,
  diffs: ItemDiff[],
  currentItems: ExtractedItem[],
  isInitialBaseline: boolean
): AiSummary {
  const added = diffs.filter((d) => d.changeType === 'added').length
  const changed = diffs.filter((d) => d.changeType === 'changed').length
  const removed = diffs.filter((d) => d.changeType === 'removed').length
  const totalFieldsChanged = diffs.reduce((acc, d) => acc + d.fieldDiffs.length, 0)
  const generatedAt = new Date().toISOString()

  if (isInitialBaseline) {
    return {
      headline: `Baseline established for ${monitor.name} (${currentItems.length} structured records indexed).`,
      impact: 'LOW',
      bullets: [
        `Captured ${currentItems.length} active records as the reference snapshot for future change detection.`,
        'Zero prior baseline existed; toggle Sandbox to v2 or re-run later to compute field-level deltas.'
      ],
      actionItems: [
        'Verify extracted prices, stock states, and feature columns in the Extracted Data Table.',
        'Trigger a subsequent run after upstream updates to generate automated diff alerts.'
      ],
      generatedAt,
      stats: { added: 0, changed: 0, removed: 0, totalFieldsChanged: 0 }
    }
  }

  if (diffs.length === 0) {
    return {
      headline: `No material changes detected on ${monitor.name} across ${currentItems.length} monitored records.`,
      impact: 'LOW',
      bullets: [
        `All ${currentItems.length} tracked records match the previous verified snapshot field-for-field.`,
        'No pricing adjustments, stock transitions, or catalog additions were observed.'
      ],
      actionItems: ['Continue scheduled checks; no immediate commercial response required.'],
      generatedAt,
      stats: { added: 0, changed: 0, removed: 0, totalFieldsChanged: 0 }
    }
  }

  let hasHighImpactTrigger = diffs.length >= 3 || removed > 0
  const bullets: string[] = []
  const actionItems: string[] = []

  for (const diff of diffs) {
    if (diff.changeType === 'added') {
      const priceField = diff.fieldDiffs.find((f) => f.field === 'Price')?.after
      const stockField = diff.fieldDiffs.find((f) => f.field === 'Stock / Quota')?.after
      bullets.push(
        `New record added: ${diff.itemName}${priceField ? ` listed at ${priceField}` : ''}${stockField ? ` (${stockField})` : ''}.`
      )
      continue
    }

    if (diff.changeType === 'removed') {
      bullets.push(`Record removed from page: ${diff.itemName}.`)
      continue
    }

    const fieldSummaries: string[] = []
    for (const f of diff.fieldDiffs) {
      if (f.field === 'Price') {
        const beforeNum = parseNumericPrice(f.before)
        const afterNum = parseNumericPrice(f.after)
        if (beforeNum && afterNum && beforeNum > 0) {
          const pct = ((afterNum - beforeNum) / beforeNum) * 100
          const absPct = Math.abs(pct)
          if (absPct >= 10) {
            hasHighImpactTrigger = true
          }
          const sign = pct > 0 ? '+' : ''
          fieldSummaries.push(`price moved ${f.before} -> ${f.after} (${sign}${pct.toFixed(1)}%)`)
        } else {
          fieldSummaries.push(`price changed ${f.before} -> ${f.after}`)
        }
      } else if (f.field === 'Stock / Quota') {
        if ((f.after ?? '').toLowerCase().includes('out of stock')) {
          hasHighImpactTrigger = true
        }
        fieldSummaries.push(`availability/quota updated from "${f.before}" to "${f.after}"`)
      } else if (f.field === 'Features') {
        fieldSummaries.push(`feature set updated (${f.after})`)
      } else {
        fieldSummaries.push(`${f.field.toLowerCase()} changed from "${f.before}" to "${f.after}"`)
      }
    }

    bullets.push(`${diff.itemName}: ${fieldSummaries.join('; ')}.`)
  }

  const impact: ImpactLevel = hasHighImpactTrigger ? 'HIGH' : 'MEDIUM'

  const hasPriceChange = diffs.some((d) => d.fieldDiffs.some((f) => f.field === 'Price'))
  const hasOutOfStock = diffs.some((d) =>
    d.fieldDiffs.some(
      (f) => f.field === 'Stock / Quota' && (f.after ?? '').toLowerCase().includes('out of stock')
    )
  )
  const hasFeatureOrNewItem =
    added > 0 || diffs.some((d) => d.fieldDiffs.some((f) => f.field === 'Features'))

  if (hasPriceChange) {
    actionItems.push('Review margin positioning and update internal pricing battlecards for affected tiers/SKUs.')
  }
  if (hasOutOfStock) {
    actionItems.push('Capitalize on competitor stockout by boosting ad visibility on matching in-stock alternatives.')
  }
  if (hasFeatureOrNewItem) {
    actionItems.push('Inspect newly introduced capabilities or SKUs and brief product/sales stakeholders.')
  }
  if (actionItems.length === 0) {
    actionItems.push('Export the Change Diff Log to Excel and share with the commercial operations owner.')
  }

  const parts: string[] = []
  if (changed > 0) parts.push(`${changed} updated`)
  if (added > 0) parts.push(`${added} added`)
  if (removed > 0) parts.push(`${removed} removed`)

  return {
    headline: `${impact} impact alert on ${monitor.name}: ${parts.join(', ')} (${totalFieldsChanged} field deltas).`,
    impact,
    bullets,
    actionItems,
    generatedAt,
    stats: {
      added,
      changed,
      removed,
      totalFieldsChanged
    }
  }
}
