export const DEFAULT_SETTINGS = {
  rounds: 6,
  roundSec: 180,
  restSec: 60,
  prepSec: 10,
  warnSec: 10,
  level: 'medium',
  callPace: 'normal',
  callStyle: 'names',
  voice: true,
  volume: 0.8,
  speechRate: 1.1,
}

// Seconds between combo calls: [min, max]. A random gap in this range is used each time.
export const CALL_PACES = [
  { id: 'off', label: 'Kapalı', range: null },
  { id: 'slow', label: 'Seyrek', range: [6, 10] },
  { id: 'normal', label: 'Normal', range: [4, 7] },
  { id: 'fast', label: 'Sık', range: [2.5, 4.5] },
]

export const PRESETS = [
  { id: 'amateur', label: 'Amatör maç', hint: '3 × 3 dk · 1 dk', values: { rounds: 3, roundSec: 180, restSec: 60 } },
  { id: 'bag', label: 'Torba', hint: '6 × 3 dk · 1 dk', values: { rounds: 6, roundSec: 180, restSec: 60 } },
  { id: 'hiit', label: 'HIIT', hint: '8 × 1 dk · 30 sn', values: { rounds: 8, roundSec: 60, restSec: 30 } },
  { id: 'pro', label: 'Profesyonel', hint: '12 × 3 dk · 1 dk', values: { rounds: 12, roundSec: 180, restSec: 60 } },
]

export const presetMatches = (settings, preset) =>
  Object.entries(preset.values).every(([k, v]) => settings[k] === v)
