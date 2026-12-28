export type SandboxVersion = 'v1' | 'v2'
export type ExtractionStrategy = 'network-json' | 'dom-fallback'
export type BrowserMode = 'headless' | 'visible'
export type MonitorKind = 'sandbox-pricing' | 'sandbox-catalog' | 'custom'
export type MonitorStatus = 'idle' | 'running' | 'success' | 'error'
export type ChangeType = 'added' | 'changed' | 'removed'
export type ImpactLevel = 'HIGH' | 'MEDIUM' | 'LOW'
export type ThemeMode = 'dark' | 'light'

export interface ExtractedItem {
  id: string
  name: string
  category?: string
  price?: string
  numericPrice?: number
  currency?: string
  stockStatus?: string
  billingCycle?: string
  features?: string[]
  badge?: string
  url?: string
  metadata?: Record<string, string | number | boolean>
}

export interface FieldDiff {
  field: string
  before?: string
  after?: string
}

export interface ItemDiff {
  itemId: string
  itemName: string
  changeType: ChangeType
  fieldDiffs: FieldDiff[]
}

export interface AiSummary {
  headline: string
  impact: ImpactLevel
  bullets: string[]
  actionItems: string[]
  generatedAt: string
  stats: {
    added: number
    changed: number
    removed: number
    totalFieldsChanged: number
  }
}

export interface SnapshotRecord {
  id: string
  monitorId: string
  capturedAt: string
  durationMs: number
  strategy: ExtractionStrategy
  status: 'success' | 'error'
  errorMessage?: string
  screenshotPath?: string
  sourceUrl: string
  sandboxVersion?: SandboxVersion
  items: ExtractedItem[]
  diffFromPrevious?: ItemDiff[]
  aiSummary?: AiSummary
}

export interface MonitorConfig {
  id: string
  name: string
  url: string
  kind: MonitorKind
  customSelector?: string
  createdAt: string
  status: MonitorStatus
  lastRunAt?: string
  lastError?: string
  latestSnapshotId?: string
  isRunning?: boolean
}

export interface BrowserInfo {
  found: boolean
  engine: 'chrome' | 'edge' | 'chromium' | 'none'
  displayName: string
  executablePath?: string
}

export interface AppStateSnapshot {
  monitors: MonitorConfig[]
  snapshotsByMonitor: Record<string, SnapshotRecord[]>
  sandboxVersion: SandboxVersion
  sandboxPort: number
  browserMode: BrowserMode
  browserInfo: BrowserInfo
  theme: ThemeMode
}

export interface AddMonitorPayload {
  name: string
  url: string
  customSelector?: string
}

export interface ExportResult {
  canceled: boolean
  filePath?: string
  rowCount?: number
}
