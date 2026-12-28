import fs from 'node:fs'
import path from 'node:path'
import { chromium, type Browser, type Page, type Response } from 'playwright-core'
import type {
  BrowserInfo,
  BrowserMode,
  ExtractedItem,
  ExtractionStrategy
} from '../../shared/types'

export interface ScrapeInput {
  monitorId: string
  url: string
  customSelector?: string
  browserMode: BrowserMode
  browserInfo: BrowserInfo
  screenshotsDir: string
  timeoutMs?: number
}

export interface ScrapeResult {
  status: 'success' | 'error'
  strategy: ExtractionStrategy
  durationMs: number
  items: ExtractedItem[]
  screenshotPath?: string
  errorMessage?: string
}

function normalizeJsonRecord(raw: Record<string, unknown>, index: number, sourceUrl: string): ExtractedItem {
  const id = String(raw.id ?? raw.sku ?? raw.slug ?? `item-${index + 1}`)
  const name = String(raw.name ?? raw.title ?? raw.planName ?? `Item ${index + 1}`)
  const category = raw.category ? String(raw.category) : undefined
  const price = raw.price !== undefined ? String(raw.price) : undefined
  const numericPrice = typeof raw.numericPrice === 'number' ? raw.numericPrice : undefined
  const currency = raw.currency ? String(raw.currency) : undefined
  const stockStatus = raw.stockStatus
    ? String(raw.stockStatus)
    : raw.stock !== undefined
      ? String(raw.stock)
      : raw.quota !== undefined
        ? String(raw.quota)
        : undefined
  const billingCycle = raw.billingCycle ? String(raw.billingCycle) : undefined
  const badge = raw.badge ? String(raw.badge) : undefined
  const features = Array.isArray(raw.features)
    ? raw.features.map((f) => String(f)).filter(Boolean)
    : undefined

  return {
    id,
    name,
    category,
    price,
    numericPrice,
    currency,
    stockStatus,
    billingCycle,
    badge,
    features,
    url: raw.url ? String(raw.url) : sourceUrl
  }
}

function extractItemsFromJsonPayload(payload: unknown, sourceUrl: string): ExtractedItem[] {
  if (!payload || typeof payload !== 'object') return []

  let candidates: unknown[] = []
  if (Array.isArray(payload)) {
    candidates = payload
  } else {
    const obj = payload as Record<string, unknown>
    const arrayKey = ['items', 'products', 'plans', 'tiers', 'data', 'results'].find((k) =>
      Array.isArray(obj[k])
    )
    if (arrayKey && Array.isArray(obj[arrayKey])) {
      candidates = obj[arrayKey] as unknown[]
    }
  }

  const objects = candidates.filter(
    (entry): entry is Record<string, unknown> =>
      Boolean(entry) && typeof entry === 'object' && !Array.isArray(entry)
  )

  if (objects.length === 0) return []

  const meaningful = objects.filter(
    (obj) =>
      'name' in obj ||
      'title' in obj ||
      'planName' in obj ||
      'price' in obj ||
      'sku' in obj ||
      'id' in obj
  )

  return meaningful.map((obj, idx) => normalizeJsonRecord(obj, idx, sourceUrl))
}

interface DomRawItem {
  id: string
  name: string
  category?: string
  price?: string
  stockStatus?: string
  badge?: string
  features?: string[]
  url?: string
}

async function extractDomFallback(
  page: Page,
  customSelector: string | undefined,
  sourceUrl: string
): Promise<ExtractedItem[]> {
  const rawItems = await page.evaluate<DomRawItem[], { selector?: string }>(
    ({ selector }) => {
      const priceRegex = /(?:[$€£¥]\s?\d+(?:[.,]\d{1,2})?(?:\s?\/\s?(?:mo|yr|month|year))?)/i
      const stockRegex = /\b(in stock|out of stock|low stock|available|sold out|\d+\s+seats)\b/i

      if (selector && selector.trim()) {
        const nodes = Array.from(document.querySelectorAll(selector.trim()))
        return nodes.slice(0, 60).map((el, idx) => {
          const text = (el.textContent || '').replace(/\s+/g, ' ').trim()
          const heading = el.querySelector('h1,h2,h3,h4,strong,[data-pulse-name]')?.textContent?.trim()
          const priceMatch = text.match(priceRegex)?.[0]
          const stockMatch = text.match(stockRegex)?.[0]
          const link = el.querySelector('a')?.getAttribute('href') || undefined
          return {
            id: el.getAttribute('data-item-id') || `dom-${idx + 1}`,
            name: heading || text.slice(0, 64) || `Element ${idx + 1}`,
            price: priceMatch,
            stockStatus: stockMatch,
            features: text.length > 0 ? [text.slice(0, 120)] : [],
            url: link
          }
        })
      }

      const structuredCards = Array.from(document.querySelectorAll('[data-pulse-item="true"]'))
      if (structuredCards.length > 0) {
        return structuredCards.map((el, idx) => {
          const id = el.getAttribute('data-item-id') || `dom-${idx + 1}`
          const name = el.querySelector('[data-pulse-name]')?.textContent?.trim() || `Item ${idx + 1}`
          const price = el.querySelector('[data-pulse-price]')?.textContent?.trim() || undefined
          const stockStatus = el.querySelector('[data-pulse-stock]')?.textContent?.trim() || undefined
          const category = el.querySelector('[data-pulse-category]')?.textContent?.trim() || undefined
          const badge = el.querySelector('[data-pulse-badge]')?.textContent?.trim() || undefined
          const featureNodes = Array.from(el.querySelectorAll('[data-pulse-features] li'))
          const features =
            featureNodes.length > 0
              ? featureNodes.map((n) => (n.textContent || '').trim()).filter(Boolean)
              : (el.querySelector('[data-pulse-features]')?.textContent || '')
                  .split('·')
                  .map((s) => s.trim())
                  .filter(Boolean)
          return { id, name, category, price, stockStatus, badge, features }
        })
      }

      // Generic semantic fallback for arbitrary public websites
      const genericCandidates = Array.from(
        document.querySelectorAll('article, [class*="card"], [class*="product"], [class*="plan"], tr')
      )
      const results: Array<{
        id: string
        name: string
        price?: string
        stockStatus?: string
        features?: string[]
        url?: string
      }> = []

      for (const el of genericCandidates) {
        const text = (el.textContent || '').replace(/\s+/g, ' ').trim()
        if (text.length < 6 || text.length > 600) continue
        const priceMatch = text.match(priceRegex)?.[0]
        const heading =
          el.querySelector('h1, h2, h3, h4, strong, a')?.textContent?.replace(/\s+/g, ' ').trim() || ''
        if (!heading && !priceMatch) continue
        const stockMatch = text.match(stockRegex)?.[0]
        const href = el.querySelector('a')?.getAttribute('href') || undefined
        results.push({
          id: `dom-${results.length + 1}`,
          name: (heading || text).slice(0, 72),
          price: priceMatch,
          stockStatus: stockMatch,
          features: [text.slice(0, 120)],
          url: href
        })
        if (results.length >= 25) break
      }

      if (results.length === 0) {
        const headings = Array.from(document.querySelectorAll('h1, h2, h3'))
          .map((h) => (h.textContent || '').replace(/\s+/g, ' ').trim())
          .filter(Boolean)
          .slice(0, 10)
        return headings.map((h, idx) => ({
          id: `heading-${idx + 1}`,
          name: h.slice(0, 96),
          category: 'Page Heading',
          features: [document.title || 'Public Web Page']
        }))
      }

      return results
    },
    { selector: customSelector }
  )

  return rawItems.map((item, idx) => ({
    id: item.id || `dom-${idx + 1}`,
    name: item.name,
    category: 'category' in item ? item.category : undefined,
    price: item.price,
    stockStatus: item.stockStatus,
    badge: 'badge' in item ? item.badge : undefined,
    features: item.features,
    url: item.url
      ? new URL(item.url, sourceUrl).toString()
      : sourceUrl
  }))
}

export async function runPlaywrightScrape(input: ScrapeInput): Promise<ScrapeResult> {
  const startedAt = Date.now()
  const timeoutMs = input.timeoutMs ?? 20_000

  if (!input.browserInfo.found || !input.browserInfo.executablePath) {
    return {
      status: 'error',
      strategy: 'dom-fallback',
      durationMs: Date.now() - startedAt,
      items: [],
      errorMessage:
        'System Chrome or Edge executable was not detected. Install Google Chrome or Microsoft Edge to run Playwright captures.'
    }
  }

  fs.mkdirSync(input.screenshotsDir, { recursive: true })
  const screenshotPath = path.join(
    input.screenshotsDir,
    `${input.monitorId}-${Date.now()}.png`
  )

  let browser: Browser | null = null
  let page: Page | null = null

  try {
    browser = await chromium.launch({
      executablePath: input.browserInfo.executablePath,
      headless: input.browserMode === 'headless',
      args: ['--no-sandbox', '--disable-dev-shm-usage']
    })

    const context = await browser.newContext({
      viewport: { width: 1280, height: 800 }
    })
    page = await context.newPage()
    page.setDefaultTimeout(timeoutMs)

    const targetOrigin = new URL(input.url).origin
    const interceptedItems: ExtractedItem[] = []

    page.on('response', async (response: Response) => {
      try {
        if (response.status() < 200 || response.status() >= 300) return
        const contentType = response.headers()['content-type'] || ''
        if (!contentType.includes('application/json')) return
        const resUrl = new URL(response.url())
        if (resUrl.origin !== targetOrigin) return
        const payload = await response.json()
        const parsed = extractItemsFromJsonPayload(payload, input.url)
        if (parsed.length > 0) {
          interceptedItems.push(...parsed)
        }
      } catch {
        // Ignore unparseable or third-party JSON frames.
      }
    })

    await page.goto(input.url, { waitUntil: 'domcontentloaded', timeout: timeoutMs })

    // Allow client-side XHR/fetch + DOM hydration to complete cleanly
    if (input.customSelector && input.customSelector.trim()) {
      await page
        .waitForSelector(input.customSelector.trim(), { timeout: Math.min(8000, timeoutMs) })
        .catch(() => undefined)
    } else {
      await page
        .waitForSelector('[data-pulse-ready="true"]', { timeout: 3500 })
        .catch(() => page?.waitForLoadState('networkidle', { timeout: 4000 }).catch(() => undefined))
    }

    await page.waitForTimeout(input.browserMode === 'visible' ? 750 : 250)

    let strategy: ExtractionStrategy = 'network-json'
    let items: ExtractedItem[] = []

    if (interceptedItems.length > 0 && !input.customSelector?.trim()) {
      strategy = 'network-json'
      // Deduplicate by id while preserving order
      const seen = new Set<string>()
      items = interceptedItems.filter((item) => {
        if (seen.has(item.id)) return false
        seen.add(item.id)
        return true
      })
    } else {
      strategy = 'dom-fallback'
      items = await extractDomFallback(page, input.customSelector, input.url)
    }

    await page.screenshot({ path: screenshotPath, fullPage: false })

    return {
      status: 'success',
      strategy,
      durationMs: Math.max(1, Date.now() - startedAt),
      items,
      screenshotPath
    }
  } catch (err) {
    if (page) {
      await page.screenshot({ path: screenshotPath, fullPage: false }).catch(() => undefined)
    }
    const message = err instanceof Error ? err.message : 'Unknown Playwright capture error.'
    return {
      status: 'error',
      strategy: 'dom-fallback',
      durationMs: Math.max(1, Date.now() - startedAt),
      items: [],
      screenshotPath: fs.existsSync(screenshotPath) ? screenshotPath : undefined,
      errorMessage: message
    }
  } finally {
    if (browser) {
      await browser.close().catch(() => undefined)
    }
  }
}
