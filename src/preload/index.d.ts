import type { PagePulseApi } from './index'

declare global {
  interface Window {
    pagePulse: PagePulseApi
  }
}
