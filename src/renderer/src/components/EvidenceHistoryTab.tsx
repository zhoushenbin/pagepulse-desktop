import React from 'react'
import { AlertCircle, Camera, CheckCircle2, Clock, Cpu } from 'lucide-react'
import type { SnapshotRecord } from '../../../shared/types'

interface EvidenceHistoryTabProps {
  isDark: boolean
  snapshots: SnapshotRecord[]
  selectedSnapshot?: SnapshotRecord
  screenshotDataUrl?: string | null
  onSelectSnapshot: (snapshotId: string) => void
}

export const EvidenceHistoryTab: React.FC<EvidenceHistoryTabProps> = ({
  isDark,
  snapshots,
  selectedSnapshot,
  screenshotDataUrl,
  onSelectSnapshot
}) => {
  const card = isDark
    ? 'bg-[#111827] border-slate-800'
    : 'bg-white border-slate-200 shadow-xs'
  const muted = isDark ? 'text-slate-400' : 'text-slate-500'

  if (snapshots.length === 0) {
    return (
      <div className={`rounded-2xl border p-10 text-center ${card}`}>
        <Camera className={`mx-auto h-9 w-9 mb-2.5 ${muted}`} />
        <h3 className="text-sm font-semibold mb-1">No Run History Recorded</h3>
        <p className={`text-xs ${muted}`}>
          Execute a monitor run to archive timestamped Playwright screenshots and telemetry logs.
        </p>
      </div>
    )
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
      {/* Run History Timeline */}
      <div className={`lg:col-span-4 rounded-2xl border p-4 space-y-2.5 ${card}`}>
        <div className="px-1 pb-1">
          <h3 className="text-sm font-semibold">Run History ({snapshots.length})</h3>
          <p className={`text-xs ${muted}`}>Select any run to inspect its screenshot</p>
        </div>

        <div className="space-y-2 max-h-[520px] overflow-y-auto pr-1">
          {snapshots.map((snap, idx) => {
            const active = snap.id === selectedSnapshot?.id
            const isOk = snap.status === 'success'
            return (
              <button
                key={snap.id}
                type="button"
                onClick={() => onSelectSnapshot(snap.id)}
                className={`w-full text-left rounded-xl border p-3 transition ${
                  active
                    ? isDark
                      ? 'border-indigo-500 bg-indigo-500/10'
                      : 'border-indigo-500 bg-indigo-50'
                    : isDark
                      ? 'border-slate-800 bg-[#0b0f17] hover:border-slate-700'
                      : 'border-slate-200 bg-slate-50 hover:border-slate-300'
                }`}
              >
                <div className="flex items-center justify-between gap-2 mb-1">
                  <span className="inline-flex items-center gap-1.5 text-xs font-semibold">
                    {isOk ? (
                      <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" />
                    ) : (
                      <AlertCircle className="h-3.5 w-3.5 text-rose-400" />
                    )}
                    Run #{snapshots.length - idx}
                    {snap.sandboxVersion && (
                      <span className="rounded bg-indigo-500/15 px-1.5 py-0.5 font-mono text-[10px] uppercase text-indigo-400">
                        {snap.sandboxVersion}
                      </span>
                    )}
                  </span>
                  <span className={`font-mono text-[11px] ${muted}`}>{snap.durationMs}ms</span>
                </div>

                <div className={`flex items-center justify-between text-[11px] ${muted}`}>
                  <span>{new Date(snap.capturedAt).toLocaleTimeString()}</span>
                  <span className="font-mono">{snap.strategy}</span>
                </div>
              </button>
            )
          })}
        </div>
      </div>

      {/* Screenshot Viewport */}
      <div className={`lg:col-span-8 rounded-2xl border p-5 ${card}`}>
        {selectedSnapshot ? (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="text-sm font-semibold">Playwright Viewport Capture (1280×800)</h3>
                <p className={`text-xs font-mono ${muted}`}>{selectedSnapshot.sourceUrl}</p>
              </div>
              <div className="flex items-center gap-2 text-xs">
                <span
                  className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 font-mono ${
                    isDark ? 'border-slate-700 bg-[#0b0f17]' : 'border-slate-200 bg-slate-50'
                  }`}
                >
                  <Cpu className="h-3.5 w-3.5 text-indigo-400" />
                  {selectedSnapshot.strategy}
                </span>
                <span
                  className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 font-mono ${
                    isDark ? 'border-slate-700 bg-[#0b0f17]' : 'border-slate-200 bg-slate-50'
                  }`}
                >
                  <Clock className="h-3.5 w-3.5 text-emerald-400" />
                  {selectedSnapshot.durationMs} ms
                </span>
              </div>
            </div>

            {selectedSnapshot.errorMessage && (
              <div className="rounded-xl border border-rose-500/40 bg-rose-500/10 p-3 text-xs text-rose-400">
                <strong>Error Log:</strong> {selectedSnapshot.errorMessage}
              </div>
            )}

            {screenshotDataUrl ? (
              <div className="overflow-hidden rounded-xl border border-slate-700/70 bg-black/40">
                <img
                  src={screenshotDataUrl}
                  alt="Captured web page evidence"
                  className="w-full h-auto max-h-[480px] object-contain"
                />
              </div>
            ) : (
              <div
                className={`rounded-xl border p-12 text-center text-xs ${
                  isDark ? 'border-slate-800 bg-[#0b0f17]' : 'border-slate-200 bg-slate-50'
                } ${muted}`}
              >
                No screenshot file found for this run.
              </div>
            )}
          </div>
        ) : null}
      </div>
    </div>
  )
}
