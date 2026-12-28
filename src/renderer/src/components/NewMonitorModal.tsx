import React, { useState } from 'react'
import { Globe, Lock, Plus, ShieldCheck, X } from 'lucide-react'

interface NewMonitorModalProps {
  isOpen: boolean
  isDark: boolean
  onClose: () => void
  onSubmit: (payload: { name: string; url: string; customSelector?: string }) => Promise<void>
}

export const NewMonitorModal: React.FC<NewMonitorModalProps> = ({
  isOpen,
  isDark,
  onClose,
  onSubmit
}) => {
  const [name, setName] = useState('')
  const [url, setUrl] = useState('')
  const [customSelector, setCustomSelector] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)

  if (!isOpen) return null

  const surface = isDark
    ? 'bg-[#111827] border-slate-800 text-slate-100'
    : 'bg-white border-slate-200 text-slate-900'
  const inputBg = isDark
    ? 'bg-[#0b0f17] border-slate-700 text-slate-100 placeholder:text-slate-500 focus:border-indigo-500'
    : 'bg-slate-50 border-slate-300 text-slate-900 placeholder:text-slate-400 focus:border-indigo-600'
  const muted = isDark ? 'text-slate-400' : 'text-slate-500'

  const handleSubmit = async (e: React.FormEvent): Promise<void> => {
    e.preventDefault()
    setError(null)
    setSubmitting(true)
    try {
      await onSubmit({
        name: name.trim(),
        url: url.trim(),
        customSelector: customSelector.trim() || undefined
      })
      setName('')
      setUrl('')
      setCustomSelector('')
      onClose()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to add monitor.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="new-monitor-title"
    >
      <div className={`w-full max-w-lg rounded-2xl border shadow-2xl ${surface}`}>
        <div
          className={`flex items-center justify-between px-6 py-4 border-b ${
            isDark ? 'border-slate-800' : 'border-slate-200'
          }`}
        >
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-500/15 text-indigo-400">
              <Globe className="h-4 w-4" />
            </div>
            <div>
              <h2 id="new-monitor-title" className="text-base font-semibold tracking-tight">
                Add Custom Public URL Monitor
              </h2>
              <p className={`text-xs ${muted}`}>
                Dual-path Playwright extraction with SSRF protection
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className={`rounded-lg p-1.5 transition ${
              isDark ? 'hover:bg-slate-800 text-slate-400' : 'hover:bg-slate-100 text-slate-500'
            }`}
            aria-label="Close modal"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div>
            <label className="block text-xs font-medium uppercase tracking-wider mb-1.5">
              Monitor Name
            </label>
            <input
              type="text"
              required
              minLength={2}
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Stripe Billing Pricing"
              className={`w-full rounded-xl border px-3.5 py-2.5 text-sm outline-none transition ${inputBg}`}
            />
          </div>

          <div>
            <label className="block text-xs font-medium uppercase tracking-wider mb-1.5">
              Public Target URL (HTTPS)
            </label>
            <div className="relative">
              <Lock className="absolute left-3.5 top-3 h-4 w-4 text-emerald-500" />
              <input
                type="url"
                required
                value={url}
                onChange={(e) => setUrl(e.target.value)}
                placeholder="https://example.com/pricing"
                className={`w-full rounded-xl border pl-10 pr-3.5 py-2.5 text-sm font-mono outline-none transition ${inputBg}`}
              />
            </div>
            <p className={`mt-1.5 flex items-center gap-1.5 text-xs ${muted}`}>
              <ShieldCheck className="h-3.5 w-3.5 text-emerald-500 shrink-0" />
              Rejects non-HTTPS schemes, localhost, and private RFC1918 IP ranges.
            </p>
          </div>

          <div>
            <label className="block text-xs font-medium uppercase tracking-wider mb-1.5">
              Optional CSS Selector <span className={`font-normal normal-case ${muted}`}>(leave blank for auto-extraction)</span>
            </label>
            <input
              type="text"
              value={customSelector}
              onChange={(e) => setCustomSelector(e.target.value)}
              placeholder=".pricing-card, article.product-tile"
              className={`w-full rounded-xl border px-3.5 py-2.5 text-sm font-mono outline-none transition ${inputBg}`}
            />
          </div>

          {error && (
            <div className="rounded-xl border border-rose-500/40 bg-rose-500/10 px-3.5 py-2.5 text-xs text-rose-400">
              {error}
            </div>
          )}

          <div
            className={`flex items-center justify-end gap-2.5 pt-2 border-t ${
              isDark ? 'border-slate-800' : 'border-slate-200'
            }`}
          >
            <button
              type="button"
              onClick={onClose}
              className={`rounded-xl px-4 py-2 text-sm font-medium transition ${
                isDark
                  ? 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
              }`}
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-indigo-500 disabled:opacity-50 transition"
            >
              <Plus className="h-4 w-4" />
              {submitting ? 'Validating...' : 'Create Monitor'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
