import fs from 'node:fs'
import path from 'node:path'
import type { BrowserInfo } from '../../shared/types'

interface BrowserCandidate {
  engine: 'chrome' | 'edge' | 'chromium'
  displayName: string
  paths: string[]
}

export function detectSystemBrowser(): BrowserInfo {
  const candidates: BrowserCandidate[] = []

  if (process.platform === 'darwin') {
    candidates.push(
      {
        engine: 'chrome',
        displayName: 'Google Chrome',
        paths: ['/Applications/Google Chrome.app/Contents/MacOS/Google Chrome']
      },
      {
        engine: 'edge',
        displayName: 'Microsoft Edge',
        paths: ['/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge']
      },
      {
        engine: 'chromium',
        displayName: 'Chromium / Brave',
        paths: [
          '/Applications/Chromium.app/Contents/MacOS/Chromium',
          '/Applications/Brave Browser.app/Contents/MacOS/Brave Browser'
        ]
      }
    )
  } else if (process.platform === 'win32') {
    const programFiles = process.env['PROGRAMFILES'] || 'C:\\Program Files'
    const programFilesX86 = process.env['PROGRAMFILES(X86)'] || 'C:\\Program Files (x86)'
    const localAppData = process.env['LOCALAPPDATA'] || ''

    candidates.push(
      {
        engine: 'chrome',
        displayName: 'Google Chrome',
        paths: [
          path.join(programFiles, 'Google', 'Chrome', 'Application', 'chrome.exe'),
          path.join(programFilesX86, 'Google', 'Chrome', 'Application', 'chrome.exe'),
          ...(localAppData
            ? [path.join(localAppData, 'Google', 'Chrome', 'Application', 'chrome.exe')]
            : [])
        ]
      },
      {
        engine: 'edge',
        displayName: 'Microsoft Edge',
        paths: [
          path.join(programFiles, 'Microsoft', 'Edge', 'Application', 'msedge.exe'),
          path.join(programFilesX86, 'Microsoft', 'Edge', 'Application', 'msedge.exe')
        ]
      }
    )
  } else {
    candidates.push(
      {
        engine: 'chrome',
        displayName: 'Google Chrome',
        paths: ['/usr/bin/google-chrome', '/usr/bin/google-chrome-stable']
      },
      {
        engine: 'edge',
        displayName: 'Microsoft Edge',
        paths: ['/usr/bin/microsoft-edge']
      },
      {
        engine: 'chromium',
        displayName: 'Chromium',
        paths: ['/usr/bin/chromium', '/usr/bin/chromium-browser']
      }
    )
  }

  for (const candidate of candidates) {
    for (const candidatePath of candidate.paths) {
      try {
        if (fs.existsSync(candidatePath)) {
          return {
            found: true,
            engine: candidate.engine,
            displayName: candidate.displayName,
            executablePath: candidatePath
          }
        }
      } catch {
        // Continue checking remaining browser candidates.
      }
    }
  }

  return {
    found: false,
    engine: 'none',
    displayName: 'No System Chrome/Edge Found'
  }
}
