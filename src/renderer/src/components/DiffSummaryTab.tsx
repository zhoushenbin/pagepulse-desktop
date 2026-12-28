import React from 'react'
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Eye,
  Sparkles,
  TrendingUp
} from 'lucide-react'
import type { SnapshotRecord } from '../../../shared/types'

interface DiffSummaryTabProps {
  isDark: boolean
  latestSnapshot?: SnapshotRecord
  screenshotDataUrl?: string | null
  onOpenEvidence: () => void
  onRunSelected: () => void
}

export const DiffSummaryTab: React.FC<DiffSummaryTabProps> = ({
  isDark,
  latestSnapshot,
  screenshotDataUrl,
  onOpenEvidence,
  onRunSelected
}) => {
  const card = isDark
    ? 'bg-[#111827] border-slate-800'
    : 'bg-white border-slate-200 shadow-xs'
  const muted = isDark ? 'text-slate-400' : 'text-slate-500'
  const innerCard = isDark
    ? 'bg-[#0b0f17] border-slate-800'
    : 'bg-slate-50 border-slate-200'

  if (!latestSnapshot) {
    return (
      <div className={`rounded-2xl border p-10 text-center ${card}`}>
        <Sparkles className="mx-auto h-10 w-10 text-indigo-400 mb-3" />
        <h3 className="text-base font-semibold mb-1">No Captured Snapshot Yet</h3>
        <p className={`text-sm max-w-md mx-auto mb-5 ${muted}`}>
          Run a Playwright scrape against this target to capture structured records, a full-page
          visual screenshot, and a baseline for field-level change detection.
        </p>
        <button
          type="button"
          onClick={onRunSelected}
          className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-500 transition"
        >
          Run Initial Baseline Capture
        </button>
      </div>
    )
  }

  if (latestSnapshot.status === 'error') {
    return (
      <div className="rounded-2xl border border-rose-500/40 bg-rose-500/10 p-6">
        <div className="flex items-start gap-3">
          <AlertTriangle className="h-5 w-5 text-rose-400 shrink-0 mt-0.5" />
          <div>
            <h3 className="text-sm font-semibold text-rose-400">Latest Capture Failed</h3>
            <p className={`text-sm mt-1 ${isDark ? 'text-slate-300' : 'text-slate-700'}`}>
              {latestSnapshot.errorMessage || 'Playwright encountered an unexpected error.'}
            </p>
            {screenshotDataUrl && (
              <button
                type="button"
                onClick={onOpenEvidence}
                className="mt-3 inline-flex items-center gap-1.5 text-xs font-medium text-indigo-400 hover:underline"
              >
                <Eye className="h-3.5 w-3.5" />
                Inspect failure screenshot in Visual Evidence
              </button>
            )}
          </div>
        </div>
      </div>
    )
  }

  const ai = latestSnapshot.aiSummary
  const diffs = latestSnapshot.diffFromPrevious ?? []

  const impactStyles =
    ai?.impact === 'HIGH'
      ? 'bg-rose-500/15 text-rose-400 border-rose-500/30'
      : ai?.impact === 'MEDIUM'
        ? 'bg-amber-500/15 text-amber-400 border-amber-500/30'
        : 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30'

  return (
    <div className="grid grid-cols-1 xl:grid-cols-12 gap-4">
      <div className="xl:col-span-8 space-y-4">
        {/* Zero-Key AI Change Summary */}
        <section className={`rounded-2xl border p-4 ${card}`}>
          <div className="flex flex-wrap items-center justify-between gap-2 mb-2.5">
            <div className="flex items-center gap-2.5">
              <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-indigo-500/15 text-indigo-400">
                <Sparkles className="h-4 w-4" />
              </div>
              <div>
                <h3 className="text-sm font-semibold">AI Executive Change Summary</h3>
                <p className={`text-[11px] ${muted}`}>
                  Deterministic Zero-Key Briefing · Generated{' '}
                  {new Date(latestSnapshot.capturedAt).toLocaleTimeString()}
                </p>
              </div>
            </div>
            {ai && (
              <span
                className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold tracking-wide ${impactStyles}`}
              >
                <TrendingUp className="h-3 w-3" />
                {ai.impact} IMPACT
              </span>
            )}
          </div>

          {ai && (
            <div className="space-y-3">
              <p className="text-xs font-semibold leading-relaxed">{ai.headline}</p>

              <div className={`rounded-xl border p-3 space-y-1.5 ${innerCard}`}>
                <div className="text-[11px] font-semibold uppercase tracking-wider text-indigo-400">
                  Key Detected Findings
                </div>
                <ul className="space-y-1">
                  {ai.bullets.map((bullet, idx) => (
                    <li key={idx} className="flex items-start gap-2 text-xs leading-snug">
                      <span className="mt-1.5 h-1.5 w-1.5 rounded-full bg-indigo-400 shrink-0" />
                      <span>{bullet}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                {ai.actionItems.map((action, idx) => (
                  <div
                    key={idx}
                    className={`flex items-start gap-2 rounded-xl border px-3 py-2 text-[11px] leading-snug ${innerCard}`}
                  >
                    <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400 shrink-0 mt-0.5" />
                    <span>{action}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </section>

        {/* Field-Level Snapshot Diff */}
        <section className={`rounded-2xl border p-4 ${card}`}>
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-sm font-semibold">Field-Level Snapshot Diff</h3>
              <p className={`text-xs ${muted}`}>
                Comparing current run against previous verified capture
              </p>
            </div>
            <div className="flex items-center gap-2 text-xs">
              <span className="rounded-full bg-emerald-500/15 px-2.5 py-0.5 font-medium text-emerald-400">
                +{ai?.stats.added ?? 0} added
              </span>
              <span className="rounded-full bg-amber-500/15 px-2.5 py-0.5 font-medium text-amber-400">
                ~{ai?.stats.changed ?? 0} changed
              </span>
              <span className="rounded-full bg-rose-500/15 px-2.5 py-0.5 font-medium text-rose-400">
                -{ai?.stats.removed ?? 0} removed
              </span>
            </div>
          </div>

          {diffs.length === 0 ? (
            <div className={`rounded-xl border p-6 text-center text-sm ${innerCard} ${muted}`}>
              No field deltas in this snapshot. Toggle Sandbox from{' '}
              <span className="font-mono font-semibold text-indigo-400">v1</span> to{' '}
              <span className="font-mono font-semibold text-indigo-400">v2</span> and click{' '}
              <strong>Run Selected</strong> to inspect live field-level diffs.
            </div>
          ) : (
            <div className="space-y-3">
              {diffs.map((item) => {
                const badgeClass =
                  item.changeType === 'added'
                    ? 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30'
                    : item.changeType === 'removed'
                      ? 'bg-rose-500/15 text-rose-400 border-rose-500/30'
                      : 'bg-amber-500/15 text-amber-400 border-amber-500/30'

                return (
                  <div key={item.itemId} className={`rounded-xl border p-4 ${innerCard}`}>
                    <div className="flex items-center justify-between gap-2 mb-2.5">
                      <div className="flex items-center gap-2.5">
                        <span
                          className={`rounded-md border px-2 py-0.5 text-[11px] font-bold uppercase tracking-wider ${badgeClass}`}
                        >
                          {item.changeType}
                        </span>
                        <span className="text-sm font-semibold">{item.itemName}</span>
                      </div>
                      <span className={`font-mono text-xs ${muted}`}>{item.itemId}</span>
                    </div>

                    <div className="space-y-2">
                      {item.fieldDiffs.map((fd, idx) => (
                        <div
                          key={idx}
                          className={`flex flex-wrap items-center gap-2 text-xs rounded-lg px-3 py-2 ${
                            isDark ? 'bg-[#111827]' : 'bg-white border border-slate-200'
                          }`}
                        >
                          <span className={`font-semibold min-w-28 ${muted}`}>{fd.field}</span>
                          {fd.before !== undefined && (
                            <span className="rounded-md bg-rose-500/10 px-2 py-0.5 font-mono text-rose-400 line-through">
                              {fd.before}
                            </span>
                          )}
                          {fd.before !== undefined && fd.after !== undefined && (
                            <ArrowRight className={`h-3.5 w-3.5 ${muted}`} />
                          )}
                          {fd.after !== undefined && (
                            <span className="rounded-md bg-emerald-500/15 px-2 py-0.5 font-mono font-semibold text-emerald-400">
                              {fd.after}
                            </span>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                )
              })}
            </div>
          )}
        </section>
      </div>

      {/* Right Column: Live Capture Evidence Card */}
      <div className="xl:col-span-4 space-y-5">
        <section className={`rounded-2xl border p-5 ${card}`}>
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-sm font-semibold">Verified Screenshot Evidence</h3>
            <button
              type="button"
              onClick={onOpenEvidence}
              className="inline-flex items-center gap-1 text-xs font-medium text-indigo-400 hover:underline"
            >
              <Eye className="h-3.5 w-3.5" />
              Full View
            </button>
          </div>

          {screenshotDataUrl ? (
            <button
              type="button"
              onClick={onOpenEvidence}
              className="group relative block w-full overflow-hidden rounded-xl border border-slate-700/60"
            >
              <img
                src={screenshotDataUrl}
                alt="Latest captured page evidence"
                className="w-full h-52 object-cover object-top transition duration-200 group-hover:scale-[1.02]"
              />
            </button>
          ) : (
            <div className={`rounded-xl border p-8 text-center text-xs ${innerCard} ${muted}`}>
              Screenshot preview unavailable.
            </div>
          )}

          <dl className="mt-4 space-y-2 text-xs">
            <div className="flex justify-between">
              <dt className={muted}>Extraction Path</dt>
              <dd className="font-mono font-semibold text-indigo-400">
                {latestSnapshot.strategy}
              </dd>
            </div>
            <div className="flex justify-between">
              <dt className={muted}>Capture Latency</dt>
              <dd className="font-mono">{latestSnapshot.durationMs} ms</dd>
            </div>
            <div className="flex justify-between">
              <dt className={muted}>Records Indexed</dt>
              <dd className="font-mono">{latestSnapshot.items.length} items</dd>
            </div>
            {latestSnapshot.sandboxVersion && (
              <div className="flex justify-between">
                <dt className={muted}>Sandbox Release</dt>
                <dd className="font-mono uppercase">{latestSnapshot.sandboxVersion}</dd>
              </div>
            )}
          </dl>
        </section>
      </div>
    </div>
  )
}
