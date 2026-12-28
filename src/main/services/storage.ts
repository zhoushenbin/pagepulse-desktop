import fs from 'node:fs'
import path from 'node:path'
import type { BrowserMode, MonitorConfig, SnapshotRecord, ThemeMode } from '../../shared/types'

export interface PersistedStore {
  monitors: MonitorConfig[]
  snapshotsByMonitor: Record<string, SnapshotRecord[]>
  browserMode: BrowserMode
  theme: ThemeMode
}

const MAX_SNAPSHOTS_PER_MONITOR = 20

function createDefaultMonitors(sandboxPort: number): MonitorConfig[] {
  const now = new Date().toISOString()
  return [
    {
      id: 'mon-sandbox-pricing',
      name: 'CloudMetrics Pro Pricing',
      url: `http://127.0.0.1:${sandboxPort}/pricing`,
      kind: 'sandbox-pricing',
      createdAt: now,
      status: 'idle'
    },
    {
      id: 'mon-sandbox-catalog',
      name: 'NordicGear Store Catalog',
      url: `http://127.0.0.1:${sandboxPort}/catalog`,
      kind: 'sandbox-catalog',
      createdAt: now,
      status: 'idle'
    }
  ]
}

export class StorageService {
  readonly baseDir: string
  readonly stateFilePath: string
  readonly screenshotsDir: string

  constructor(baseDir: string) {
    this.baseDir = baseDir
    this.stateFilePath = path.join(baseDir, 'state.json')
    this.screenshotsDir = path.join(baseDir, 'screenshots')
    fs.mkdirSync(this.baseDir, { recursive: true })
    fs.mkdirSync(this.screenshotsDir, { recursive: true })
  }

  load(sandboxPort: number): PersistedStore {
    if (!fs.existsSync(this.stateFilePath)) {
      const initial: PersistedStore = {
        monitors: createDefaultMonitors(sandboxPort),
        snapshotsByMonitor: {},
        browserMode: 'headless',
        theme: 'dark'
      }
      this.save(initial)
      return initial
    }

    try {
      const raw = fs.readFileSync(this.stateFilePath, 'utf8')
      const parsed = JSON.parse(raw) as Partial<PersistedStore>
      const monitors = Array.isArray(parsed.monitors) && parsed.monitors.length > 0
        ? parsed.monitors.map((mon) => {
            // Rebind sandbox monitors to the current ephemeral localhost port on app launch
            if (mon.kind === 'sandbox-pricing') {
              return { ...mon, url: `http://127.0.0.1:${sandboxPort}/pricing`, isRunning: false }
            }
            if (mon.kind === 'sandbox-catalog') {
              return { ...mon, url: `http://127.0.0.1:${sandboxPort}/catalog`, isRunning: false }
            }
            return { ...mon, isRunning: false }
          })
        : createDefaultMonitors(sandboxPort)

      return {
        monitors,
        snapshotsByMonitor: parsed.snapshotsByMonitor ?? {},
        browserMode: parsed.browserMode === 'visible' ? 'visible' : 'headless',
        theme: parsed.theme === 'light' ? 'light' : 'dark'
      }
    } catch {
      const fallback: PersistedStore = {
        monitors: createDefaultMonitors(sandboxPort),
        snapshotsByMonitor: {},
        browserMode: 'headless',
        theme: 'dark'
      }
      this.save(fallback)
      return fallback
    }
  }

  save(store: PersistedStore): void {
    const trimmedSnapshots: Record<string, SnapshotRecord[]> = {}
    for (const [monitorId, list] of Object.entries(store.snapshotsByMonitor)) {
      trimmedSnapshots[monitorId] = list.slice(0, MAX_SNAPSHOTS_PER_MONITOR)
    }

    const payload: PersistedStore = {
      ...store,
      snapshotsByMonitor: trimmedSnapshots
    }

    const tempPath = `${this.stateFilePath}.tmp.${process.pid}.${Date.now()}`
    fs.writeFileSync(tempPath, JSON.stringify(payload, null, 2), 'utf8')
    fs.renameSync(tempPath, this.stateFilePath)
  }

  isSafeScreenshotPath(targetPath: string): boolean {
    const resolvedDir = path.resolve(this.screenshotsDir)
    const resolvedTarget = path.resolve(targetPath)
    return resolvedTarget.startsWith(resolvedDir + path.sep) && fs.existsSync(resolvedTarget)
  }
}
