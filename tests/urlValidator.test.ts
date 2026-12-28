import { describe, expect, it } from 'vitest'
import { validateMonitorUrl } from '../src/main/utils/urlValidator'

describe('validateMonitorUrl', () => {
  it('accepts valid public HTTPS URLs', () => {
    const res = validateMonitorUrl('https://stripe.com/pricing', 51234)
    expect(res.valid).toBe(true)
    expect(res.normalizedUrl).toBe('https://stripe.com/pricing')
  })

  it('allows the app own ephemeral sandbox port on 127.0.0.1', () => {
    const res = validateMonitorUrl('http://127.0.0.1:51234/pricing', 51234)
    expect(res.valid).toBe(true)
  })

  it('blocks arbitrary localhost ports and private IPv4/IPv6 ranges (SSRF protection)', () => {
    expect(validateMonitorUrl('http://127.0.0.1:8080/admin', 51234).valid).toBe(false)
    expect(validateMonitorUrl('https://localhost/secret', 51234).valid).toBe(false)
    expect(validateMonitorUrl('https://10.0.0.12/internal', 51234).valid).toBe(false)
    expect(validateMonitorUrl('https://192.168.1.50/router', 51234).valid).toBe(false)
    expect(validateMonitorUrl('https://169.254.169.254/latest/meta-data/', 51234).valid).toBe(false)
    expect(validateMonitorUrl('https://[::1]/admin', 51234).valid).toBe(false)
    expect(validateMonitorUrl('https://service.internal/health', 51234).valid).toBe(false)
  })

  it('rejects non-HTTPS public URLs, unsafe schemes, and embedded credentials', () => {
    expect(validateMonitorUrl('http://example.com/pricing', 51234).valid).toBe(false)
    expect(validateMonitorUrl('file:///etc/passwd', 51234).valid).toBe(false)
    expect(validateMonitorUrl('javascript:alert(1)', 51234).valid).toBe(false)
    expect(validateMonitorUrl('https://user:pass@example.com', 51234).valid).toBe(false)
  })
})
