import React, { useCallback, useEffect, useMemo, useState } from 'react'
import {
  Activity,
  Camera,
  CheckCircle2,
  Database,
  ExternalLink,
  Eye,
  EyeOff,
  FileSpreadsheet,
  FileText,
  Layers,
  MonitorCheck,
  Moon,
  Play,
  PlayCircle,
  Plus,
  RefreshCw,
  Sparkles,
  Sun,
  Table2,
  Trash2,
  Zap
} from 'lucide-react'
import type {
  AppStateSnapshot,
  BrowserMode,
  SandboxVersion,
  SnapshotRecord
} from '../../shared/types'
import { DiffSummaryTab } from './components/DiffSummaryTab'
import { EvidenceHistoryTab } from './components/EvidenceHistoryTab'
import { ExtractedTableTab } from './components/ExtractedTableTab'
import { NewMonitorModal } from './components/NewMonitorModal'

type ActiveTab = 'diff' | 'table' | 'evidence'

interface ToastMessage {
  id: number
  tone: 'success' | 'error' | 'info'
  text: string
}

export function App(): React.ReactElement {
  const [state, setState] = useState<AppStateSnapshot | null>(null)
  const [selectedMonitorId, setSelectedMonitorId] = useState<string>('')
  const [selectedSnapshotId, setSelectedSnapshotId] = useState<string>('')
  const [activeTab, setActiveTab] = useState<ActiveTab>('diff')
  const [isNewModalOpen, setIsNewModalOpen] = useState(false)
  const [isRunningAll, setIsRunningAll] = useState(false)
  const [screenshotDataUrl, setScreenshotDataUrl] = useState<string | null>(null)
  const [toast, setToast] = useState<ToastMessage | null>(null)

  const pushToast = useCallback((tone: ToastMessage['tone'], text: string) => {
    const id = Date.now()
    setToast({ id, tone, text })
    window.setTimeout(() => {
      setToast((prev) => (prev?.id === id ? null : prev))
    }, 4500)
  }, [])

  const syncState = useCallback((next: AppStateSnapshot) => {
    setState(next)
    setSelectedMonitorId((prev) => {
      if (prev && next.monitors.some((m) => m.id === prev)) return prev
      return next.monitors[0]?.id ?? ''
    })
  }, [])

  useEffect(() => {
    window.pagePulse.getState().then(syncState).catch((err) => {
      pushToast('error', err instanceof Error ? err.message : 'Failed to load app state.')
    })

    const unsubscribe = window.pagePulse.onStateUpdated((updated) => {
      syncState(updated)
    })
    return unsubscribe
  }, [syncState, pushToast])

  const selectedMonitor = useMemo(
    () => state?.monitors.find((m) => m.id === selectedMonitorId),
    [state, selectedMonitorId]
  )

  const monitorSnapshots: SnapshotRecord[] = useMemo(() => {
    if (!state || !selectedMonitorId) return []
    return state.snapshotsByMonitor[selectedMonitorId] ?? []
  }, [state, selectedMonitorId])

  const latestSuccessSnapshot = useMemo(() => {
    return monitorSnapshots.find((s) => s.status === 'success') ?? monitorSnapshots[0]
  }, [monitorSnapshots])

  const inspectedSnapshot = useMemo(() => {
    if (activeTab === 'evidence' && selectedSnapshotId) {
      return monitorSnapshots.find((s) => s.id === selectedSnapshotId) ?? monitorSnapshots[0]
    }
    return latestSuccessSnapshot
  }, [activeTab, selectedSnapshotId, monitorSnapshots, latestSuccessSnapshot])

  useEffect(() => {
    setSelectedSnapshotId(monitorSnapshots[0]?.id ?? '')
  }, [selectedMonitorId, monitorSnapshots])

  useEffect(() => {
    let active = true
    const targetPath = inspectedSnapshot?.screenshotPath
    if (!targetPath) {
      setScreenshotDataUrl(null)
      return
    }
    window.pagePulse.readScreenshot(targetPath).then((dataUrl) => {
      if (active) setScreenshotDataUrl(dataUrl)
    })
    return () => {
      active = false
    }
  }, [inspectedSnapshot?.id, inspectedSnapshot?.screenshotPath])

  if (!state) {
    return (
      <div className="flex h-screen items-center justify-center bg-[#0b0f17] text-slate-300 text-sm">
        Initializing PagePulse Desktop...
      </div>
    )
  }

  const isDark = state.theme === 'dark'
  const rootBg = isDark ? 'bg-[#0b0f17] text-slate-100' : 'bg-slate-50 text-slate-900'
  const headerBg = isDark ? 'bg-[#0f1522] border-slate-800' : 'bg-white border-slate-200'
  const sidebarBg = isDark ? 'bg-[#0f1522] border-slate-800' : 'bg-white border-slate-200'
  const cardBg = isDark ? 'bg-[#111827] border-slate-800' : 'bg-white border-slate-200 shadow-xs'
  const muted = isDark ? 'text-slate-400' : 'text-slate-500'

  const totalItemsExtracted = state.monitors.reduce((acc, m) => {
    const latest = (state.snapshotsByMonitor[m.id] ?? []).find((s) => s.status === 'success')
    return acc + (latest?.items.length ?? 0)
  }, 0)

  const totalDetectedChanges = state.monitors.reduce((acc, m) => {
    const latest = (state.snapshotsByMonitor[m.id] ?? []).find((s) => s.status === 'success')
    return acc + (latest?.diffFromPrevious?.length ?? 0)
  }, 0)

  const selectedDiffCount = latestSuccessSnapshot?.diffFromPrevious?.length ?? 0

  const handleSandboxToggle = async (version: SandboxVersion): Promise<void> => {
    const updated = await window.pagePulse.setSandboxVersion(version)
    syncState(updated)
    pushToast(
      'info',
      `Built-in sandbox switched to ${version.toUpperCase()} (${
        version === 'v1' ? 'Baseline' : 'Updated Pricing & Stock'
      }).`
    )
  }

  const handleBrowserMode = async (mode: BrowserMode): Promise<void> => {
    const updated = await window.pagePulse.setBrowserMode(mode)
    syncState(updated)
  }

  const handleThemeToggle = async (): Promise<void> => {
    const updated = await window.pagePulse.setTheme(isDark ? 'light' : 'dark')
    syncState(updated)
  }

  const handleRunOne = async (monitorId: string): Promise<void> => {
    try {
      const snap = await window.pagePulse.runMonitor(monitorId)
      if (snap.status === 'success') {
        const deltaCount = snap.diffFromPrevious?.length ?? 0
        pushToast(
          'success',
          `Captured ${snap.items.length} records via ${snap.strategy} (${snap.durationMs}ms)${
            deltaCount > 0 ? ` · ${deltaCount} diff(s) detected` : ''
          }.`
        )
      } else {
        pushToast('error', snap.errorMessage || 'Capture failed.')
      }
    } catch (err) {
      pushToast('error', err instanceof Error ? err.message : 'Unable to run monitor.')
    }
  }

  const handleRunAll = async (): Promise<void> => {
    setIsRunningAll(true)
    try {
      const results = await window.pagePulse.runAllMonitors()
      const okCount = results.filter((r) => r.status === 'success').length
      pushToast('success', `Completed ${okCount}/${results.length} Playwright monitor captures.`)
    } catch (err) {
      pushToast('error', err instanceof Error ? err.message : 'Run All failed.')
    } finally {
      setIsRunningAll(false)
    }
  }

  const handleExportExcel = async (): Promise<void> => {
    try {
      const res = await window.pagePulse.exportExcel()
      if (!res.canceled && res.filePath) {
        pushToast('success', `Exported styled Excel report (${res.rowCount ?? 0} rows).`)
      }
    } catch (err) {
      pushToast('error', err instanceof Error ? err.message : 'Excel export failed.')
    }
  }

  const handleExportCsv = async (): Promise<void> => {
    try {
      const res = await window.pagePulse.exportCsv()
      if (!res.canceled && res.filePath) {
        pushToast('success', `Exported CSV (${res.rowCount ?? 0} rows).`)
      }
    } catch (err) {
      pushToast('error', err instanceof Error ? err.message : 'CSV export failed.')
    }
  }

  const handleAddMonitor = async (payload: {
    name: string
    url: string
    customSelector?: string
  }): Promise<void> => {
    const created = await window.pagePulse.addMonitor(payload)
    setSelectedMonitorId(created.id)
    pushToast('success', `Added monitor "${created.name}".`)
  }

  const handleDeleteMonitor = async (monitorId: string, name: string): Promise<void> => {
    try {
      const updated = await window.pagePulse.deleteMonitor(monitorId)
      syncState(updated)
      pushToast('info', `Removed monitor "${name}".`)
    } catch (err) {
      pushToast('error', err instanceof Error ? err.message : 'Cannot remove monitor.')
    }
  }

  return (
    <div className={`flex h-screen flex-col overflow-hidden ${rootBg}`}>
      {/* Top Command Bar */}
      <header className={`flex items-center justify-between gap-2 border-b px-4 py-2.5 ${headerBg}`}>
        <div className="flex items-center gap-2.5 shrink-0">
          <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-indigo-600 text-white shadow-sm">
            <Activity className="h-4 w-4" />
          </div>
          <div>
            <div className="flex items-center gap-1.5">
              <h1 className="text-sm font-bold tracking-tight whitespace-nowrap">PagePulse Desktop</h1>
              <span className="rounded-md bg-indigo-500/15 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-indigo-400">
                v1.0
              </span>
            </div>
            <p className={`text-[10px] whitespace-nowrap ${muted}`}>
              Playwright Dual-Path · AI Diff · Excel
            </p>
          </div>
        </div>

        {/* Center Controls: Sandbox v1/v2 + Browser Mode */}
        <div className="flex items-center gap-2 shrink-0">
          {/* Sandbox v1/v2 Switcher */}
          <div
            className={`flex items-center gap-1 rounded-xl border p-1 ${
              isDark ? 'border-slate-800 bg-[#0b0f17]' : 'border-slate-200 bg-slate-100'
            }`}
          >
            <span className={`px-1.5 text-[11px] font-semibold whitespace-nowrap ${muted}`}>
              Sandbox Site:
            </span>
            <button
              type="button"
              onClick={() => handleSandboxToggle('v1')}
              className={`rounded-lg px-2 py-1 text-[11px] font-semibold whitespace-nowrap transition ${
                state.sandboxVersion === 'v1'
                  ? 'bg-indigo-600 text-white shadow-xs'
                  : isDark
                    ? 'text-slate-400 hover:text-slate-200'
                    : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              v1 (Baseline)
            </button>
            <button
              type="button"
              onClick={() => handleSandboxToggle('v2')}
              className={`rounded-lg px-2 py-1 text-[11px] font-semibold whitespace-nowrap transition ${
                state.sandboxVersion === 'v2'
                  ? 'bg-emerald-600 text-white shadow-xs'
                  : isDark
                    ? 'text-slate-400 hover:text-slate-200'
                    : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              v2 (Updated)
            </button>
          </div>

          {/* Headless vs Visible Toggle */}
          <div
            className={`flex items-center gap-0.5 rounded-xl border p-1 ${
              isDark ? 'border-slate-800 bg-[#0b0f17]' : 'border-slate-200 bg-slate-100'
            }`}
          >
            <button
              type="button"
              onClick={() => handleBrowserMode('headless')}
              className={`inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-medium whitespace-nowrap transition ${
                state.browserMode === 'headless'
                  ? isDark
                    ? 'bg-slate-800 text-white'
                    : 'bg-white text-slate-900 shadow-xs'
                  : muted
              }`}
            >
              <EyeOff className="h-3 w-3" />
              Headless
            </button>
            <button
              type="button"
              onClick={() => handleBrowserMode('visible')}
              className={`inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-medium whitespace-nowrap transition ${
                state.browserMode === 'visible'
                  ? isDark
                    ? 'bg-slate-800 text-white'
                    : 'bg-white text-slate-900 shadow-xs'
                  : muted
              }`}
            >
              <Eye className="h-3 w-3" />
              Watch Live
            </button>
          </div>
        </div>

        {/* Right Actions */}
        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            disabled={!selectedMonitor || selectedMonitor.isRunning}
            onClick={() => selectedMonitor && handleRunOne(selectedMonitor.id)}
            className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-3 py-1.5 text-xs font-semibold whitespace-nowrap text-white hover:bg-indigo-500 disabled:opacity-50 transition"
          >
            {selectedMonitor?.isRunning ? (
              <RefreshCw className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <Play className="h-3.5 w-3.5" />
            )}
            Run Selected
          </button>

          <button
            type="button"
            disabled={isRunningAll}
            onClick={handleRunAll}
            className={`inline-flex items-center gap-1.5 rounded-xl border px-2.5 py-1.5 text-xs font-semibold whitespace-nowrap transition ${
              isDark
                ? 'border-slate-700 bg-slate-800/80 text-slate-200 hover:bg-slate-800'
                : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-50'
            }`}
          >
            <PlayCircle className="h-3.5 w-3.5 text-emerald-400" />
            {isRunningAll ? 'Running...' : 'Run All'}
          </button>

          <button
            type="button"
            onClick={handleExportExcel}
            className={`inline-flex items-center gap-1.5 rounded-xl border px-2.5 py-1.5 text-xs font-semibold whitespace-nowrap transition ${
              isDark
                ? 'border-slate-700 bg-slate-800/80 text-emerald-400 hover:bg-slate-800'
                : 'border-slate-300 bg-white text-emerald-700 hover:bg-slate-50'
            }`}
          >
            <FileSpreadsheet className="h-3.5 w-3.5" />
            Export Excel
          </button>

          <button
            type="button"
            onClick={handleExportCsv}
            className={`inline-flex items-center gap-1.5 rounded-xl border px-2.5 py-1.5 text-xs font-semibold whitespace-nowrap transition ${
              isDark
                ? 'border-slate-700 bg-slate-800/80 text-slate-300 hover:bg-slate-800'
                : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-50'
            }`}
          >
            <FileText className="h-3.5 w-3.5" />
            CSV
          </button>

          <button
            type="button"
            onClick={handleThemeToggle}
            aria-label="Toggle color theme"
            className={`rounded-xl border p-1.5 transition ${
              isDark
                ? 'border-slate-700 bg-slate-800/80 text-amber-300 hover:bg-slate-800'
                : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-50'
            }`}
          >
            {isDark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
          </button>
        </div>
      </header>

      {/* Main Body */}
      <div className="flex flex-1 overflow-hidden">
        {/* Left Sidebar */}
        <aside className={`w-76 shrink-0 border-r flex flex-col justify-between p-4 ${sidebarBg}`}>
          <div className="space-y-3 overflow-y-auto pr-1">
            <div className="flex items-center justify-between px-1">
              <span className={`text-[11px] font-bold uppercase tracking-wider ${muted}`}>
                Monitors ({state.monitors.length})
              </span>
              <button
                type="button"
                onClick={() => setIsNewModalOpen(true)}
                className="inline-flex items-center gap-1 rounded-lg bg-indigo-600/15 px-2.5 py-1 text-xs font-semibold text-indigo-400 hover:bg-indigo-600/25 transition"
              >
                <Plus className="h-3.5 w-3.5" />
                New Monitor
              </button>
            </div>

            <div className="space-y-2">
              {state.monitors.map((mon) => {
                const isSelected = mon.id === selectedMonitorId
                const snaps = state.snapshotsByMonitor[mon.id] ?? []
                const latestOk = snaps.find((s) => s.status === 'success')
                const diffCount = latestOk?.diffFromPrevious?.length ?? 0

                const statusDot = mon.isRunning
                  ? 'bg-indigo-400 animate-pulse'
                  : mon.status === 'error'
                    ? 'bg-rose-400'
                    : mon.status === 'success'
                      ? 'bg-emerald-400'
                      : 'bg-slate-500'

                return (
                  <div
                    key={mon.id}
                    onClick={() => setSelectedMonitorId(mon.id)}
                    role="button"
                    tabIndex={0}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') setSelectedMonitorId(mon.id)
                    }}
                    className={`group rounded-xl border p-3.5 cursor-pointer transition ${
                      isSelected
                        ? isDark
                          ? 'border-indigo-500/80 bg-indigo-500/10'
                          : 'border-indigo-500 bg-indigo-50/70'
                        : isDark
                          ? 'border-slate-800 bg-[#0b0f17] hover:border-slate-700'
                          : 'border-slate-200 bg-slate-50 hover:border-slate-300'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-2 min-w-0">
                        <span className={`h-2 w-2 rounded-full shrink-0 ${statusDot}`} />
                        <span className="truncate text-xs font-semibold">{mon.name}</span>
                      </div>

                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          title="Run monitor"
                          onClick={(e) => {
                            e.stopPropagation()
                            handleRunOne(mon.id)
                          }}
                          className={`rounded-md p-1 transition ${
                            isDark
                              ? 'text-slate-400 hover:bg-slate-800 hover:text-indigo-400'
                              : 'text-slate-500 hover:bg-slate-200 hover:text-indigo-600'
                          }`}
                        >
                          {mon.isRunning ? (
                            <RefreshCw className="h-3.5 w-3.5 animate-spin text-indigo-400" />
                          ) : (
                            <Play className="h-3.5 w-3.5" />
                          )}
                        </button>
                        {mon.kind === 'custom' && (
                          <button
                            type="button"
                            title="Delete custom monitor"
                            onClick={(e) => {
                              e.stopPropagation()
                              handleDeleteMonitor(mon.id, mon.name)
                            }}
                            className="rounded-md p-1 text-slate-500 hover:bg-rose-500/15 hover:text-rose-400 transition"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        )}
                      </div>
                    </div>

                    <div className={`mt-1.5 truncate font-mono text-[11px] ${muted}`}>
                      {mon.url}
                    </div>

                    <div className="mt-2.5 flex items-center justify-between gap-2 text-[11px]">
                      <span className={muted}>
                        {latestOk ? `${latestOk.items.length} items · ${latestOk.durationMs}ms` : 'Not run yet'}
                      </span>

                      {diffCount > 0 ? (
                        <span className="rounded-full bg-amber-500/15 px-2 py-0.5 font-semibold text-amber-400">
                          +{diffCount} {diffCount === 1 ? 'change' : 'changes'}
                        </span>
                      ) : latestOk ? (
                        <span className="rounded-full bg-emerald-500/10 px-2 py-0.5 font-medium text-emerald-400">
                          Synced
                        </span>
                      ) : null}
                    </div>
                  </div>
                )
              })}
            </div>
          </div>

          {/* Bottom Engine & Sandbox Status */}
          <div
            className={`mt-4 rounded-xl border p-3.5 space-y-2 text-xs ${
              isDark ? 'border-slate-800 bg-[#0b0f17]' : 'border-slate-200 bg-slate-50'
            }`}
          >
            <div className="flex items-center justify-between">
              <span className={`font-medium ${muted}`}>Browser Engine</span>
              <span
                className={`inline-flex items-center gap-1 font-semibold ${
                  state.browserInfo.found ? 'text-emerald-400' : 'text-rose-400'
                }`}
              >
                <MonitorCheck className="h-3.5 w-3.5" />
                {state.browserInfo.displayName}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className={`font-medium ${muted}`}>Local Sandbox</span>
              <span className="font-mono text-indigo-400">
                127.0.0.1:{state.sandboxPort} ({state.sandboxVersion})
              </span>
            </div>
          </div>
        </aside>

        {/* Main Content Workspace */}
        <main className="flex-1 overflow-y-auto p-6 space-y-5">
          {/* KPI Strip */}
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
            <div className={`rounded-2xl border p-4 ${cardBg}`}>
              <div className="flex items-center justify-between mb-1.5">
                <span className={`text-xs font-medium ${muted}`}>Active Monitors</span>
                <Layers className="h-4 w-4 text-indigo-400" />
              </div>
              <div className="text-2xl font-bold tracking-tight">{state.monitors.length}</div>
              <p className={`text-[11px] mt-1 ${muted}`}>
                Local sandbox + custom HTTPS targets
              </p>
            </div>

            <div className={`rounded-2xl border p-4 ${cardBg}`}>
              <div className="flex items-center justify-between mb-1.5">
                <span className={`text-xs font-medium ${muted}`}>Extracted Items</span>
                <Database className="h-4 w-4 text-emerald-400" />
              </div>
              <div className="text-2xl font-bold tracking-tight">{totalItemsExtracted}</div>
              <p className={`text-[11px] mt-1 ${muted}`}>
                Structured pricing, stock & SKU records
              </p>
            </div>

            <div className={`rounded-2xl border p-4 ${cardBg}`}>
              <div className="flex items-center justify-between mb-1.5">
                <span className={`text-xs font-medium ${muted}`}>Detected Changes</span>
                <Zap className="h-4 w-4 text-amber-400" />
              </div>
              <div className="text-2xl font-bold tracking-tight">{totalDetectedChanges}</div>
              <p className={`text-[11px] mt-1 ${muted}`}>
                Field-level deltas across latest runs
              </p>
            </div>

            <div className={`rounded-2xl border p-4 ${cardBg}`}>
              <div className="flex items-center justify-between mb-1.5">
                <span className={`text-xs font-medium ${muted}`}>Extraction Engine</span>
                <MonitorCheck className="h-4 w-4 text-sky-400" />
              </div>
              <div className="text-lg font-bold tracking-tight truncate">
                {latestSuccessSnapshot?.strategy ?? 'network-json + dom'}
              </div>
              <p className={`text-[11px] mt-1 ${muted}`}>
                {latestSuccessSnapshot
                  ? `Last capture in ${latestSuccessSnapshot.durationMs} ms`
                  : 'Playwright JSON intercept + DOM fallback'}
              </p>
            </div>
          </div>

          {/* Selected Monitor Header & Tabs */}
          {selectedMonitor && (
            <div className={`rounded-2xl border px-5 py-4 ${cardBg}`}>
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2.5">
                    <h2 className="text-base font-bold">{selectedMonitor.name}</h2>
                    {selectedDiffCount > 0 && (
                      <span className="rounded-full bg-amber-500/15 px-2.5 py-0.5 text-xs font-semibold text-amber-400">
                        {selectedDiffCount} field {selectedDiffCount === 1 ? 'change' : 'changes'}
                      </span>
                    )}
                  </div>
                  <div className="mt-1 flex items-center gap-2 text-xs">
                    <span className={`font-mono ${muted}`}>{selectedMonitor.url}</span>
                    <button
                      type="button"
                      onClick={() => window.pagePulse.openExternal(selectedMonitor.url)}
                      className="inline-flex items-center gap-1 text-indigo-400 hover:underline"
                    >
                      <ExternalLink className="h-3 w-3" />
                      Open Page
                    </button>
                  </div>
                </div>

                {/* Tab Switcher */}
                <div
                  className={`flex items-center gap-1 rounded-xl border p-1 ${
                    isDark ? 'border-slate-800 bg-[#0b0f17]' : 'border-slate-200 bg-slate-100'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => setActiveTab('diff')}
                    className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                      activeTab === 'diff'
                        ? 'bg-indigo-600 text-white shadow-xs'
                        : muted
                    }`}
                  >
                    <Sparkles className="h-3.5 w-3.5" />
                    Change Diff & AI Summary
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveTab('table')}
                    className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                      activeTab === 'table'
                        ? 'bg-indigo-600 text-white shadow-xs'
                        : muted
                    }`}
                  >
                    <Table2 className="h-3.5 w-3.5" />
                    Extracted Data Table
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveTab('evidence')}
                    className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                      activeTab === 'evidence'
                        ? 'bg-indigo-600 text-white shadow-xs'
                        : muted
                    }`}
                  >
                    <Camera className="h-3.5 w-3.5" />
                    Visual Evidence & Run History
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* Active Tab Content */}
          {activeTab === 'diff' && (
            <DiffSummaryTab
              isDark={isDark}
              latestSnapshot={latestSuccessSnapshot}
              screenshotDataUrl={screenshotDataUrl}
              onOpenEvidence={() => setActiveTab('evidence')}
              onRunSelected={() => selectedMonitor && handleRunOne(selectedMonitor.id)}
            />
          )}

          {activeTab === 'table' && (
            <ExtractedTableTab isDark={isDark} latestSnapshot={latestSuccessSnapshot} />
          )}

          {activeTab === 'evidence' && (
            <EvidenceHistoryTab
              isDark={isDark}
              snapshots={monitorSnapshots}
              selectedSnapshot={inspectedSnapshot}
              screenshotDataUrl={screenshotDataUrl}
              onSelectSnapshot={(id) => setSelectedSnapshotId(id)}
            />
          )}
        </main>
      </div>

      {/* Add Monitor Modal */}
      <NewMonitorModal
        isOpen={isNewModalOpen}
        isDark={isDark}
        onClose={() => setIsNewModalOpen(false)}
        onSubmit={handleAddMonitor}
      />

      {/* Toast Notification */}
      {toast && (
        <div
          className={`fixed bottom-5 right-5 z-50 flex items-center gap-2.5 rounded-xl border px-4 py-3 text-xs font-medium shadow-xl ${
            toast.tone === 'error'
              ? 'border-rose-500/40 bg-rose-950/90 text-rose-200'
              : toast.tone === 'success'
                ? 'border-emerald-500/40 bg-emerald-950/90 text-emerald-200'
                : 'border-indigo-500/40 bg-slate-900/95 text-slate-100'
          }`}
        >
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          <span>{toast.text}</span>
        </div>
      )}
    </div>
  )
}

export default App
