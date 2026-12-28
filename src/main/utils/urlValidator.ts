import net from 'node:net'

export interface UrlValidationResult {
  valid: boolean
  normalizedUrl?: string
  reason?: string
}

const PRIVATE_HOSTNAME_SUFFIXES = ['.local', '.internal', '.localhost', '.lan', '.home']

function isPrivateOrReservedIpv4(ip: string): boolean {
  const parts = ip.split('.').map((part) => Number(part))
  if (parts.length !== 4 || parts.some((n) => Number.isNaN(n) || n < 0 || n > 255)) {
    return true
  }
  const [a, b] = parts
  if (a === 0 || a === 10 || a === 127) return true
  if (a === 169 && b === 254) return true
  if (a === 172 && b >= 16 && b <= 31) return true
  if (a === 192 && b === 168) return true
  if (a === 100 && b >= 64 && b <= 127) return true
  if (a >= 224) return true
  return false
}

function isPrivateOrReservedIpv6(ip: string): boolean {
  const normalized = ip.toLowerCase().replace(/^\[|\]$/g, '')
  if (normalized === '::' || normalized === '::1') return true
  if (normalized.startsWith('fe80:') || normalized.startsWith('fc') || normalized.startsWith('fd')) {
    return true
  }
  if (normalized.startsWith('::ffff:')) {
    const mapped = normalized.slice('::ffff:'.length)
    if (net.isIPv4(mapped)) {
      return isPrivateOrReservedIpv4(mapped)
    }
  }
  return false
}

/**
 * Validates custom monitor URLs against SSRF and unsafe scheme risks.
 * Only public `https://` URLs are accepted for user-added monitors, unless
 * the URL explicitly targets the app's own ephemeral sandbox port on 127.0.0.1.
 */
export function validateMonitorUrl(rawUrl: string, allowedSandboxPort?: number): UrlValidationResult {
  const trimmed = rawUrl.trim()
  if (!trimmed) {
    return { valid: false, reason: 'URL is required.' }
  }

  let parsed: URL
  try {
    parsed = new URL(trimmed)
  } catch {
    return { valid: false, reason: 'Enter a valid URL starting with https://.' }
  }

  if (parsed.username || parsed.password) {
    return { valid: false, reason: 'Embedded credentials in URLs are not permitted.' }
  }

  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    return { valid: false, reason: 'Only HTTPS public URLs are allowed.' }
  }

  const hostname = parsed.hostname.toLowerCase()
  const isSandboxHost = hostname === '127.0.0.1' || hostname === 'localhost'
  const portNum = parsed.port ? Number(parsed.port) : parsed.protocol === 'https:' ? 443 : 80

  if (
    allowedSandboxPort &&
    allowedSandboxPort > 0 &&
    parsed.protocol === 'http:' &&
    isSandboxHost &&
    portNum === allowedSandboxPort
  ) {
    return { valid: true, normalizedUrl: parsed.toString() }
  }

  if (parsed.protocol !== 'https:') {
    return { valid: false, reason: 'Public monitors must use https:// (insecure http:// is blocked).' }
  }

  if (
    hostname === 'localhost' ||
    hostname === 'ip6-localhost' ||
    PRIVATE_HOSTNAME_SUFFIXES.some((suffix) => hostname.endsWith(suffix))
  ) {
    return { valid: false, reason: 'Localhost and private network hostnames are blocked.' }
  }

  const bareHost = hostname.replace(/^\[|\]$/g, '')
  const ipVersion = net.isIP(bareHost)
  if (ipVersion === 4 && isPrivateOrReservedIpv4(bareHost)) {
    return { valid: false, reason: 'Private or loopback IPv4 addresses are blocked.' }
  }
  if (ipVersion === 6 && isPrivateOrReservedIpv6(bareHost)) {
    return { valid: false, reason: 'Private or loopback IPv6 addresses are blocked.' }
  }

  if (!hostname.includes('.') && ipVersion === 0) {
    return { valid: false, reason: 'Enter a fully qualified public domain name.' }
  }

  return { valid: true, normalizedUrl: parsed.toString() }
}
