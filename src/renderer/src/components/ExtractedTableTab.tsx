import React, { useMemo, useState } from 'react'
import { Search, Table2 } from 'lucide-react'
import type { SnapshotRecord } from '../../../shared/types'

interface ExtractedTableTabProps {
  isDark: boolean
  latestSnapshot?: SnapshotRecord
}

export const ExtractedTableTab: React.FC<ExtractedTableTabProps> = ({
  isDark,
  latestSnapshot
}) => {
  const [query, setQuery] = useState('')

  const card = isDark
    ? 'bg-[#111827] border-slate-800'
    : 'bg-white border-slate-200 shadow-xs'
  const muted = isDark ? 'text-slate-400' : 'text-slate-500'

  const filteredItems = useMemo(() => {
    const items = latestSnapshot?.items ?? []
    const q = query.trim().toLowerCase()
    if (!q) return items
    return items.filter((item) =>
      [item.id, item.name, item.category, item.price, item.stockStatus, ...(item.features ?? [])]
        .filter(Boolean)
        .join(' ')
        .toLowerCase()
        .includes(q)
    )
  }, [latestSnapshot, query])

  if (!latestSnapshot || latestSnapshot.items.length === 0) {
    return (
      <div className={`rounded-2xl border p-10 text-center ${card}`}>
        <Table2 className={`mx-auto h-9 w-9 mb-2.5 ${muted}`} />
        <h3 className="text-sm font-semibold mb-1">No Structured Records Yet</h3>
        <p className={`text-xs ${muted}`}>
          Run a capture to populate normalized pricing, inventory, and feature rows.
        </p>
      </div>
    )
  }

  return (
    <div className={`rounded-2xl border overflow-hidden ${card}`}>
      <div
        className={`flex flex-wrap items-center justify-between gap-3 px-5 py-4 border-b ${
          isDark ? 'border-slate-800' : 'border-slate-200'
        }`}
      >
        <div>
          <h3 className="text-sm font-semibold">Latest Extracted Records</h3>
          <p className={`text-xs ${muted}`}>
            Strategy:{' '}
            <span className="font-mono font-semibold text-indigo-400">
              {latestSnapshot.strategy}
            </span>{' '}
            · Latency: <span className="font-mono">{latestSnapshot.durationMs} ms</span> ·{' '}
            {filteredItems.length} of {latestSnapshot.items.length} rows
          </p>
        </div>

        <div className="relative w-64">
          <Search className={`absolute left-3 top-2.5 h-3.5 w-3.5 ${muted}`} />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Filter SKU, name, feature..."
            className={`w-full rounded-xl border pl-8 pr-3 py-1.5 text-xs outline-none transition ${
              isDark
                ? 'bg-[#0b0f17] border-slate-700 text-slate-100 placeholder:text-slate-500 focus:border-indigo-500'
                : 'bg-slate-50 border-slate-300 text-slate-900 placeholder:text-slate-400 focus:border-indigo-600'
            }`}
          />
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead
            className={`uppercase tracking-wider ${
              isDark ? 'bg-[#0b0f17] text-slate-400' : 'bg-slate-50 text-slate-500'
            }`}
          >
            <tr>
              <th className="px-5 py-3 font-semibold">ID / SKU</th>
              <th className="px-5 py-3 font-semibold">Name</th>
              <th className="px-5 py-3 font-semibold">Category</th>
              <th className="px-5 py-3 font-semibold">Price</th>
              <th className="px-5 py-3 font-semibold">Stock / Quota</th>
              <th className="px-5 py-3 font-semibold">Features & Notes</th>
            </tr>
          </thead>
          <tbody className={`divide-y ${isDark ? 'divide-slate-800/80' : 'divide-slate-200'}`}>
            {filteredItems.map((item) => {
              const stockLower = (item.stockStatus || '').toLowerCase()
              const stockBadge = stockLower.includes('out')
                ? 'bg-rose-500/15 text-rose-400'
                : stockLower.includes('low')
                  ? 'bg-amber-500/15 text-amber-400'
                  : 'bg-emerald-500/15 text-emerald-400'

              return (
                <tr
                  key={item.id}
                  className={isDark ? 'hover:bg-slate-800/40' : 'hover:bg-slate-50/80'}
                >
                  <td className={`px-5 py-3.5 font-mono ${muted}`}>{item.id}</td>
                  <td className="px-5 py-3.5 font-semibold">
                    <div>{item.name}</div>
                    {item.badge && (
                      <span className="mt-1 inline-block rounded-md bg-indigo-500/15 px-2 py-0.5 text-[10px] font-semibold text-indigo-400">
                        {item.badge}
                      </span>
                    )}
                  </td>
                  <td className={`px-5 py-3.5 ${muted}`}>{item.category || '—'}</td>
                  <td className="px-5 py-3.5 font-mono font-bold text-sm">
                    {item.price || '—'}
                  </td>
                  <td className="px-5 py-3.5">
                    {item.stockStatus ? (
                      <span
                        className={`inline-block whitespace-nowrap rounded-full px-2.5 py-0.5 font-medium ${stockBadge}`}
                      >
                        {item.stockStatus}
                      </span>
                    ) : (
                      <span className={muted}>—</span>
                    )}
                  </td>
                  <td className={`px-5 py-3.5 ${muted}`}>
                    {(item.features ?? []).length > 0 ? item.features!.join(' · ') : '—'}
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
    </div>
  )
}
