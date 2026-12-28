import { contextBridge, ipcRenderer } from 'electron'
import type {
  AddMonitorPayload,
  AppStateSnapshot,
  BrowserMode,
  ExportResult,
  MonitorConfig,
  SandboxVersion,
  SnapshotRecord,
  ThemeMode
} from '../shared/types'

const pagePulseApi = {
  getState: (): Promise<AppStateSnapshot> => ipcRenderer.invoke('app:getState'),
  setSandboxVersion: (version: SandboxVersion): Promise<AppStateSnapshot> =>
    ipcRenderer.invoke('app:setSandboxVersion', version),
  setBrowserMode: (mode: BrowserMode): Promise<AppStateSnapshot> =>
    ipcRenderer.invoke('app:setBrowserMode', mode),
  setTheme: (theme: ThemeMode): Promise<AppStateSnapshot> =>
    ipcRenderer.invoke('app:setTheme', theme),
  addMonitor: (payload: AddMonitorPayload): Promise<MonitorConfig> =>
    ipcRenderer.invoke('monitors:add', payload),
  deleteMonitor: (monitorId: string): Promise<AppStateSnapshot> =>
    ipcRenderer.invoke('monitors:delete', monitorId),
  runMonitor: (monitorId: string): Promise<SnapshotRecord> =>
    ipcRenderer.invoke('monitors:runOne', monitorId),
  runAllMonitors: (): Promise<SnapshotRecord[]> => ipcRenderer.invoke('monitors:runAll'),
  exportExcel: (directPath?: string): Promise<ExportResult> =>
    ipcRenderer.invoke('export:excel', directPath),
  exportCsv: (directPath?: string): Promise<ExportResult> =>
    ipcRenderer.invoke('export:csv', directPath),
  readScreenshot: (filePath: string): Promise<string | null> =>
    ipcRenderer.invoke('evidence:readScreenshot', filePath),
  openExternal: (url: string): Promise<boolean> =>
    ipcRenderer.invoke('shell:openExternal', url),
  onStateUpdated: (callback: (state: AppStateSnapshot) => void): (() => void) => {
    const handler = (_event: Electron.IpcRendererEvent, state: AppStateSnapshot): void => {
      callback(state)
    }
    ipcRenderer.on('app:stateUpdated', handler)
    return () => {
      ipcRenderer.removeListener('app:stateUpdated', handler)
    }
  }
}

contextBridge.exposeInMainWorld('pagePulse', pagePulseApi)

export type PagePulseApi = typeof pagePulseApi
