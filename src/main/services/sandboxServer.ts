import http from 'node:http'
import type { AddressInfo } from 'node:net'
import type { ExtractedItem, SandboxVersion } from '../../shared/types'

function getPricingItems(version: SandboxVersion): ExtractedItem[] {
  if (version === 'v1') {
    return [
      {
        id: 'tier-starter',
        name: 'Starter',
        category: 'SaaS Tier',
        price: '$19/mo',
        numericPrice: 19,
        currency: 'USD',
        billingCycle: 'Monthly',
        stockStatus: '3 seats · 100K events/mo',
        badge: 'Entry',
        features: ['Core analytics', '7-day retention', 'Email support']
      },
      {
        id: 'tier-pro',
        name: 'Pro',
        category: 'SaaS Tier',
        price: '$49/mo',
        numericPrice: 49,
        currency: 'USD',
        billingCycle: 'Monthly',
        stockStatus: '10 seats · 1M events/mo',
        badge: 'Most Popular',
        features: ['Priority chat', 'Custom dashboards', '90-day retention']
      },
      {
        id: 'tier-enterprise',
        name: 'Enterprise',
        category: 'SaaS Tier',
        price: '$199/mo',
        numericPrice: 199,
        currency: 'USD',
        billingCycle: 'Monthly',
        stockStatus: '50 seats · 10M events/mo',
        badge: 'Scale',
        features: ['Dedicated CSM', '99.9% SLA', 'Custom data exports']
      }
    ]
  }

  return [
    {
      id: 'tier-starter',
      name: 'Starter',
      category: 'SaaS Tier',
      price: '$19/mo',
      numericPrice: 19,
      currency: 'USD',
      billingCycle: 'Monthly',
      stockStatus: '3 seats · 100K events/mo',
      badge: 'Entry',
      features: ['Core analytics', '7-day retention', 'Email support']
    },
    {
      id: 'tier-pro',
      name: 'Pro',
      category: 'SaaS Tier',
      price: '$69/mo',
      numericPrice: 69,
      currency: 'USD',
      billingCycle: 'Monthly',
      stockStatus: '15 seats · 2M events/mo',
      badge: 'Updated Pricing',
      features: ['Priority chat', 'Custom dashboards', '90-day retention', 'API Webhooks']
    },
    {
      id: 'tier-enterprise',
      name: 'Enterprise',
      category: 'SaaS Tier',
      price: '$249/mo',
      numericPrice: 249,
      currency: 'USD',
      billingCycle: 'Monthly',
      stockStatus: '100 seats · 25M events/mo',
      badge: 'Enterprise+',
      features: ['Dedicated CSM', '99.95% SLA', 'Custom data exports', 'SAML SSO & Audit Logs']
    }
  ]
}

function getCatalogItems(version: SandboxVersion): ExtractedItem[] {
  if (version === 'v1') {
    return [
      {
        id: 'SKU-NG-101',
        name: 'Fjord Alpine Shell Jacket',
        category: 'Outerwear',
        price: '$229.00',
        numericPrice: 229,
        currency: 'USD',
        stockStatus: 'In Stock',
        badge: 'Flagship',
        features: ['3-layer waterproof', '28,000mm rating', 'Recycled nylon']
      },
      {
        id: 'SKU-NG-102',
        name: 'Kodiak Merino Thermal Base',
        category: 'Apparel',
        price: '$89.00',
        numericPrice: 89,
        currency: 'USD',
        stockStatus: 'In Stock',
        badge: 'Core',
        features: ['240g merino wool', 'Flatlock seams', 'Odor resistant']
      },
      {
        id: 'SKU-NG-103',
        name: 'Valkyrie Carbon Trekking Poles',
        category: 'Gear',
        price: '$145.00',
        numericPrice: 145,
        currency: 'USD',
        stockStatus: 'In Stock',
        badge: 'Bestseller',
        features: ['100% carbon fiber', 'Quick-lock clamps', 'Cork grip']
      },
      {
        id: 'SKU-NG-104',
        name: 'Tundra 40L Expedition Pack',
        category: 'Packs',
        price: '$179.00',
        numericPrice: 179,
        currency: 'USD',
        stockStatus: 'Low Stock',
        badge: 'Seasonal',
        features: ['Ripstop cordura', 'Hydration sleeve', 'Rain cover included']
      }
    ]
  }

  return [
    {
      id: 'SKU-NG-101',
      name: 'Fjord Alpine Shell Jacket',
      category: 'Outerwear',
      price: '$189.00',
      numericPrice: 189,
      currency: 'USD',
      stockStatus: 'In Stock',
      badge: 'Price Drop -17%',
      features: ['3-layer waterproof', '28,000mm rating', 'Recycled nylon']
    },
    {
      id: 'SKU-NG-102',
      name: 'Kodiak Merino Thermal Base',
      category: 'Apparel',
      price: '$89.00',
      numericPrice: 89,
      currency: 'USD',
      stockStatus: 'In Stock',
      badge: 'Core',
      features: ['240g merino wool', 'Flatlock seams', 'Odor resistant']
    },
    {
      id: 'SKU-NG-103',
      name: 'Valkyrie Carbon Trekking Poles',
      category: 'Gear',
      price: '$145.00',
      numericPrice: 145,
      currency: 'USD',
      stockStatus: 'Out of Stock',
      badge: 'Restocking',
      features: ['100% carbon fiber', 'Quick-lock clamps', 'Cork grip']
    },
    {
      id: 'SKU-NG-104',
      name: 'Tundra 40L Expedition Pack',
      category: 'Packs',
      price: '$179.00',
      numericPrice: 179,
      currency: 'USD',
      stockStatus: 'Low Stock',
      badge: 'Seasonal',
      features: ['Ripstop cordura', 'Hydration sleeve', 'Rain cover included']
    },
    {
      id: 'SKU-NG-105',
      name: 'Aurora Titanium Insulated Flask',
      category: 'Hydration',
      price: '$54.00',
      numericPrice: 54,
      currency: 'USD',
      stockStatus: 'In Stock',
      badge: 'New Arrival',
      features: ['Double-wall vacuum', 'Ultralight 210g', 'Leakproof cap']
    }
  ]
}

function renderPricingHtml(version: SandboxVersion): string {
  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>CloudMetrics Pro — Enterprise Analytics Pricing (${version.toUpperCase()})</title>
  <style>
    * { box-sizing: border-box; font-family: -apple-system, BlinkMacSystemFont, "Inter", "Segoe UI", sans-serif; }
    body { margin: 0; background: #090d16; color: #f8fafc; padding: 36px; }
    .container { max-width: 1080px; margin: 0 auto; }
    .topbar { display: flex; justify-content: space-between; align-items: center; margin-bottom: 32px; border-bottom: 1px solid #1e293b; padding-bottom: 16px; }
    .brand { font-size: 20px; font-weight: 700; letter-spacing: -0.02em; color: #fff; }
    .pill { background: ${version === 'v2' ? '#312e81' : '#0f172a'}; color: ${version === 'v2' ? '#c7d2fe' : '#94a3b8'}; border: 1px solid ${version === 'v2' ? '#6366f1' : '#334155'}; padding: 6px 12px; border-radius: 999px; font-size: 12px; font-weight: 600; }
    h1 { font-size: 32px; margin: 0 0 8px; letter-spacing: -0.03em; }
    .subtitle { color: #94a3b8; margin: 0 0 28px; font-size: 15px; }
    .grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 20px; }
    .card { background: #111827; border: 1px solid #1f2937; border-radius: 14px; padding: 24px; display: flex; flex-direction: column; gap: 14px; }
    .card.highlight { border-color: #6366f1; background: linear-gradient(180deg, #161f36 0%, #111827 100%); }
    .badge { display: inline-block; width: fit-content; font-size: 11px; font-weight: 600; text-transform: uppercase; letter-spacing: 0.06em; padding: 4px 10px; border-radius: 999px; background: #1e293b; color: #93c5fd; }
    .name { font-size: 20px; font-weight: 700; margin: 0; }
    .price { font-size: 34px; font-weight: 800; letter-spacing: -0.03em; color: #fff; }
    .quota { font-size: 13px; color: #cbd5e1; background: #0f172a; padding: 8px 12px; border-radius: 8px; border: 1px solid #1e293b; }
    ul { margin: 0; padding-left: 18px; color: #94a3b8; font-size: 13px; line-height: 1.7; }
  </style>
</head>
<body>
  <div class="container">
    <div class="topbar">
      <div class="brand">CloudMetrics Pro</div>
      <div class="pill">Live Pricing Feed · Release ${version.toUpperCase()}</div>
    </div>
    <h1>Transparent Analytics Pricing</h1>
    <p class="subtitle">Real-time product telemetry, cohort funnels, and enterprise governance.</p>
    <div id="grid" class="grid"></div>
  </div>
  <script>
    fetch('/api/pricing?v=${version}')
      .then(r => r.json())
      .then(payload => {
        const grid = document.getElementById('grid');
        grid.innerHTML = payload.items.map((item, idx) => \`
          <article class="card \${idx === 1 ? 'highlight' : ''}" data-pulse-item="true" data-item-id="\${item.id}">
            <span class="badge" data-pulse-badge="true">\${item.badge || ''}</span>
            <h2 class="name" data-pulse-name="true">\${item.name}</h2>
            <div class="price" data-pulse-price="true">\${item.price}</div>
            <div class="quota" data-pulse-stock="true">\${item.stockStatus}</div>
            <ul data-pulse-features="true">\${(item.features || []).map(f => \`<li>\${f}</li>\`).join('')}</ul>
          </article>
        \`).join('');
        document.body.setAttribute('data-pulse-ready', 'true');
      });
  </script>
</body>
</html>`
}

function renderCatalogHtml(version: SandboxVersion): string {
  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>NordicGear Store — Expedition Catalog (${version.toUpperCase()})</title>
  <style>
    * { box-sizing: border-box; font-family: -apple-system, BlinkMacSystemFont, "Inter", "Segoe UI", sans-serif; }
    body { margin: 0; background: #0b111a; color: #f8fafc; padding: 36px; }
    .container { max-width: 1120px; margin: 0 auto; }
    .topbar { display: flex; justify-content: space-between; align-items: center; margin-bottom: 28px; border-bottom: 1px solid #1e293b; padding-bottom: 16px; }
    .brand { font-size: 20px; font-weight: 700; letter-spacing: -0.02em; }
    .pill { background: ${version === 'v2' ? '#064e3b' : '#0f172a'}; color: ${version === 'v2' ? '#a7f3d0' : '#94a3b8'}; border: 1px solid ${version === 'v2' ? '#10b981' : '#334155'}; padding: 6px 12px; border-radius: 999px; font-size: 12px; font-weight: 600; }
    h1 { font-size: 30px; margin: 0 0 8px; }
    .subtitle { color: #94a3b8; margin: 0 0 24px; font-size: 14px; }
    .grid { display: grid; grid-template-columns: repeat(2, 1fr); gap: 16px; }
    .card { background: #111827; border: 1px solid #1f2937; border-radius: 12px; padding: 20px; display: flex; flex-direction: column; gap: 10px; }
    .row { display: flex; justify-content: space-between; align-items: center; gap: 12px; }
    .sku { font-family: ui-monospace, monospace; font-size: 12px; color: #64748b; }
    .name { font-size: 18px; font-weight: 700; margin: 0; }
    .price { font-size: 22px; font-weight: 800; color: #f8fafc; }
    .stock { font-size: 12px; font-weight: 600; padding: 4px 10px; border-radius: 999px; }
    .stock.in { background: #064e3b; color: #6ee7b7; }
    .stock.low { background: #78350f; color: #fcd34d; }
    .stock.out { background: #7f1d1d; color: #fca5a5; }
    .meta { font-size: 12px; color: #94a3b8; }
  </style>
</head>
<body>
  <div class="container">
    <div class="topbar">
      <div class="brand">NordicGear Store</div>
      <div class="pill">Live Inventory Catalog · Release ${version.toUpperCase()}</div>
    </div>
    <h1>Alpine & Expedition Equipment</h1>
    <p class="subtitle">Public storefront pricing and real-time fulfillment inventory feed.</p>
    <div id="catalog" class="grid"></div>
  </div>
  <script>
    fetch('/api/catalog?v=${version}')
      .then(r => r.json())
      .then(payload => {
        const el = document.getElementById('catalog');
        el.innerHTML = payload.items.map(item => {
          const st = (item.stockStatus || '').toLowerCase();
          const cls = st.includes('out') ? 'out' : st.includes('low') ? 'low' : 'in';
          return \`
            <article class="card" data-pulse-item="true" data-item-id="\${item.id}">
              <div class="row">
                <span class="sku">\${item.id} · <span data-pulse-category="true">\${item.category}</span></span>
                <span class="stock \${cls}" data-pulse-stock="true">\${item.stockStatus}</span>
              </div>
              <h2 class="name" data-pulse-name="true">\${item.name}</h2>
              <div class="row">
                <div class="price" data-pulse-price="true">\${item.price}</div>
                <span class="meta" data-pulse-badge="true">\${item.badge || ''}</span>
              </div>
              <div class="meta" data-pulse-features="true">\${(item.features || []).join(' · ')}</div>
            </article>
          \`;
        }).join('');
        document.body.setAttribute('data-pulse-ready', 'true');
      });
  </script>
</body>
</html>`
}

export class SandboxServer {
  private server: http.Server | null = null
  private port = 0
  private version: SandboxVersion = 'v1'

  async start(): Promise<number> {
    if (this.server) return this.port

    this.server = http.createServer((req, res) => {
      const reqUrl = new URL(req.url || '/', `http://127.0.0.1:${this.port || 80}`)
      const pathname = reqUrl.pathname

      if (pathname === '/api/pricing') {
        const items = getPricingItems(this.version)
        res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8' })
        res.end(
          JSON.stringify({
            source: 'CloudMetrics Pro',
            version: this.version,
            updatedAt: new Date().toISOString(),
            items
          })
        )
        return
      }

      if (pathname === '/api/catalog') {
        const items = getCatalogItems(this.version)
        res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8' })
        res.end(
          JSON.stringify({
            source: 'NordicGear Store',
            version: this.version,
            updatedAt: new Date().toISOString(),
            items
          })
        )
        return
      }

      if (pathname === '/pricing') {
        res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' })
        res.end(renderPricingHtml(this.version))
        return
      }

      if (pathname === '/catalog') {
        res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' })
        res.end(renderCatalogHtml(this.version))
        return
      }

      res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' })
      res.end('Not Found')
    })

    await new Promise<void>((resolve, reject) => {
      this.server!.once('error', reject)
      this.server!.listen(0, '127.0.0.1', () => {
        const addr = this.server!.address() as AddressInfo
        this.port = addr.port
        resolve()
      })
    })

    return this.port
  }

  getPort(): number {
    return this.port
  }

  getVersion(): SandboxVersion {
    return this.version
  }

  setVersion(version: SandboxVersion): SandboxVersion {
    this.version = version
    return this.version
  }

  async stop(): Promise<void> {
    if (!this.server) return
    await new Promise<void>((resolve) => {
      this.server!.close(() => resolve())
    })
    this.server = null
    this.port = 0
  }
}
