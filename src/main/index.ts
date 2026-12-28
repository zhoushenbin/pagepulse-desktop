import fs from 'node:fs'
import path from 'node:path'
import { app, BrowserWindow, dialog, ipcMain, shell } from 'electron'
import { z } from 'zod'
import type {
  AddMonitorPayload,
  AppStateSnapshot,
  BrowserMode,
  MonitorConfig,
  SandboxVersion,
  SnapshotRecord,
  ThemeMode
} from '../shared/types'
import { buildAiChangeSummary } from './services/aiSummary'
import { detectSystemBrowser } from './services/browserDetector'
import { computeItemDiffs } from './services/diffEngine'
import { exportItemsToCsv, exportWorkbookToXlsx } from './services/excelExporter'
import { runPlaywrightScrape } from './services/playwrightScraper'
import { SandboxServer } from './services/sandboxServer'
import { StorageService, type PersistedStore } from './services/storage'
import { validateMonitorUrl } from './utils/urlValidator'

const AddMonitorSchema = z.object({
  name: z.string().trim().min(2, 'Monitor name must be at least 2 characters.').max(80),
  url: z.string().trim().min(1, 'URL is required.'),
  customSelector: z.string().trim().max(200).optional()
})

const sandboxServer = new SandboxServer()
let storage: StorageService
let store: PersistedStore
let mainWindow: BrowserWindow | null = null
const activeLocks = new Set<string>()
const browserInfo = detectSystemBrowser()

function getAppState(): AppStateSnapshot {
  return {
    monitors: store.monitors.map((m) => ({
      ...m,
      isRunning: activeLocks.has(m.id),
      status: activeLocks.has(m.id) ? 'running' : m.status
    })),
    snapshotsByMonitor: store.snapshotsByMonitor,
    sandboxVersion: sandboxServer.getVersion(),
    sandboxPort: sandboxServer.getPort(),
    browserMode: store.browserMode,
    browserInfo,
    theme: store.theme
  }
}

function broadcastState(): void {
  if (mainWindow && !mainWindow.isDestroyed()) {
    mainWindow.webContents.send('app:stateUpdated', getAppState())
  }
}

async function executeMonitorRun(monitorId: string): Promise<SnapshotRecord> {
  const monitorIndex = store.monitors.findIndex((m) => m.id === monitorId)
  if (monitorIndex === -1) {
    throw new Error('Monitor not found.')
  }
  if (activeLocks.has(monitorId)) {
    throw new Error('This monitor already has an active run in progress.')
  }

  activeLocks.add(monitorId)
  const monitor = store.monitors[monitorIndex]
  store.monitors[monitorIndex] = { ...monitor, status: 'running', isRunning: true }
  broadcastState()

  try {
    const scrape = await runPlaywrightScrape({
      monitorId: monitor.id,
      url: monitor.url,
      customSelector: monitor.customSelector,
      browserMode: store.browserMode,
      browserInfo,
      screenshotsDir: storage.screenshotsDir
    })

    const existingSnapshots = store.snapshotsByMonitor[monitor.id] ?? []
    const previousSuccess = existingSnapshots.find((s) => s.status === 'success')

    const snapshotId = `snap-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`
    let snapshot: SnapshotRecord

    if (scrape.status === 'success') {
      const isInitialBaseline = !previousSuccess
      const diffs = previousSuccess
        ? computeItemDiffs(previousSuccess.items, scrape.items)
        : []
      const aiSummary = buildAiChangeSummary(monitor, diffs, scrape.items, isInitialBaseline)

      snapshot = {
        id: snapshotId,
        monitorId: monitor.id,
        capturedAt: new Date().toISOString(),
        durationMs: scrape.durationMs,
        strategy: scrape.strategy,
        status: 'success',
        screenshotPath: scrape.screenshotPath,
        sourceUrl: monitor.url,
        sandboxVersion: monitor.kind !== 'custom' ? sandboxServer.getVersion() : undefined,
        items: scrape.items,
        diffFromPrevious: diffs,
        aiSummary
      }

      store.monitors[monitorIndex] = {
        ...store.monitors[monitorIndex],
        status: 'success',
        isRunning: false,
        lastRunAt: snapshot.capturedAt,
        lastError: undefined,
        latestSnapshotId: snapshot.id
      }
    } else {
      snapshot = {
        id: snapshotId,
        monitorId: monitor.id,
        capturedAt: new Date().toISOString(),
        durationMs: scrape.durationMs,
        strategy: scrape.strategy,
        status: 'error',
        errorMessage: scrape.errorMessage,
        screenshotPath: scrape.screenshotPath,
        sourceUrl: monitor.url,
        sandboxVersion: monitor.kind !== 'custom' ? sandboxServer.getVersion() : undefined,
        items: []
      }

      store.monitors[monitorIndex] = {
        ...store.monitors[monitorIndex],
        status: 'error',
        isRunning: false,
        lastRunAt: snapshot.capturedAt,
        lastError: scrape.errorMessage,
        latestSnapshotId: snapshot.id
      }
    }

    store.snapshotsByMonitor[monitor.id] = [snapshot, ...existingSnapshots].slice(0, 20)
    storage.save(store)
    return snapshot
  } finally {
    activeLocks.delete(monitorId)
    const idx = store.monitors.findIndex((m) => m.id === monitorId)
    if (idx !== -1 && store.monitors[idx].isRunning) {
      store.monitors[idx] = { ...store.monitors[idx], isRunning: false }
    }
    broadcastState()
  }
}

function createWindow(): void {
  mainWindow = new BrowserWindow({
    width: 1440,
    height: 900,
    minWidth: 1120,
    minHeight: 720,
    show: false,
    title: 'PagePulse Desktop',
    backgroundColor: store.theme === 'dark' ? '#0b0f17' : '#f8fafc',
    webPreferences: {
      preload: path.join(__dirname, '../preload/index.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: false
    }
  })

  mainWindow.once('ready-to-show', () => {
    mainWindow?.show()
  })

  if (process.env['ELECTRON_RENDERER_URL']) {
    mainWindow.loadURL(process.env['ELECTRON_RENDERER_URL'])
  } else {
    mainWindow.loadFile(path.join(__dirname, '../renderer/index.html'))
  }
}

function registerIpcHandlers(): void {
  ipcMain.handle('app:getState', () => getAppState())

  ipcMain.handle('app:setSandboxVersion', (_event, version: SandboxVersion) => {
    if (version !== 'v1' && version !== 'v2') {
      throw new Error('Invalid sandbox version.')
    }
    sandboxServer.setVersion(version)
    broadcastState()
    return getAppState()
  })

  ipcMain.handle('app:setBrowserMode', (_event, mode: BrowserMode) => {
    store.browserMode = mode === 'visible' ? 'visible' : 'headless'
    storage.save(store)
    broadcastState()
    return getAppState()
  })

  ipcMain.handle('app:setTheme', (_event, theme: ThemeMode) => {
    store.theme = theme === 'light' ? 'light' : 'dark'
    storage.save(store)
    broadcastState()
    return getAppState()
  })

  ipcMain.handle('monitors:add', (_event, rawPayload: AddMonitorPayload) => {
    const parsed = AddMonitorSchema.safeParse(rawPayload)
    if (!parsed.success) {
      throw new Error(parsed.error.issues[0]?.message || 'Invalid monitor input.')
    }

    const urlCheck = validateMonitorUrl(parsed.data.url, sandboxServer.getPort())
    if (!urlCheck.valid || !urlCheck.normalizedUrl) {
      throw new Error(urlCheck.reason || 'Invalid monitor URL.')
    }

    const monitor: MonitorConfig = {
      id: `mon-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      name: parsed.data.name,
      url: urlCheck.normalizedUrl,
      kind: 'custom',
      customSelector: parsed.data.customSelector || undefined,
      createdAt: new Date().toISOString(),
      status: 'idle'
    }

    store.monitors = [...store.monitors, monitor]
    storage.save(store)
    broadcastState()
    return monitor
  })

  ipcMain.handle('monitors:delete', (_event, monitorId: string) => {
    if (activeLocks.has(monitorId)) {
      throw new Error('Cannot delete a monitor while it is running.')
    }
    store.monitors = store.monitors.filter((m) => m.id !== monitorId)
    delete store.snapshotsByMonitor[monitorId]
    storage.save(store)
    broadcastState()
    return getAppState()
  })

  ipcMain.handle('monitors:runOne', async (_event, monitorId: string) => {
    return executeMonitorRun(monitorId)
  })

  ipcMain.handle('monitors:runAll', async () => {
    const results: SnapshotRecord[] = []
    for (const monitor of store.monitors) {
      if (!activeLocks.has(monitor.id)) {
        const snap = await executeMonitorRun(monitor.id)
        results.push(snap)
      }
    }
    return results
  })

  ipcMain.handle('export:excel', async (_event, directPath?: string) => {
    let targetPath = directPath
    if (!targetPath) {
      const defaultName = `pagepulse-report-${new Date().toISOString().slice(0, 10)}.xlsx`
      const result = await dialog.showSaveDialog(mainWindow!, {
        title: 'Export PagePulse Excel Report',
        defaultPath: path.join(app.getPath('documents'), defaultName),
        filters: [{ name: 'Excel Workbook', extensions: ['xlsx'] }]
      })
      if (result.canceled || !result.filePath) {
        return { canceled: true }
      }
      targetPath = result.filePath
    }

    const { rowCount } = await exportWorkbookToXlsx(
      targetPath,
      store.monitors,
      store.snapshotsByMonitor
    )
    return { canceled: false, filePath: targetPath, rowCount }
  })

  ipcMain.handle('export:csv', async (_event, directPath?: string) => {
    let targetPath = directPath
    if (!targetPath) {
      const defaultName = `pagepulse-items-${new Date().toISOString().slice(0, 10)}.csv`
      const result = await dialog.showSaveDialog(mainWindow!, {
        title: 'Export PagePulse CSV',
        defaultPath: path.join(app.getPath('documents'), defaultName),
        filters: [{ name: 'CSV File', extensions: ['csv'] }]
      })
      if (result.canceled || !result.filePath) {
        return { canceled: true }
      }
      targetPath = result.filePath
    }

    const { rowCount } = exportItemsToCsv(
      targetPath,
      store.monitors,
      store.snapshotsByMonitor
    )
    return { canceled: false, filePath: targetPath, rowCount }
  })

  ipcMain.handle('evidence:readScreenshot', (_event, filePath: string) => {
    if (!filePath || !storage.isSafeScreenshotPath(filePath)) {
      return null
    }
    const buf = fs.readFileSync(filePath)
    return `data:image/png;base64,${buf.toString('base64')}`
  })

  ipcMain.handle('shell:openExternal', async (_event, targetUrl: string) => {
    const check = validateMonitorUrl(targetUrl, sandboxServer.getPort())
    if (!check.valid || !check.normalizedUrl) {
      throw new Error(check.reason || 'Blocked external URL.')
    }
    await shell.openExternal(check.normalizedUrl)
    return true
  })
}

app.whenReady().then(async () => {
  const port = await sandboxServer.start()
  const dataDir =
    process.env['PAGEPULSE_DATA_DIR'] || path.join(app.getPath('userData'), 'pagepulse-data')
  storage = new StorageService(dataDir)
  store = storage.load(port)

  registerIpcHandlers()
  createWindow()

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow()
    }
  })
})

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit()
  }
})

app.on('before-quit', async () => {
  await sandboxServer.stop()
})
