// Boxing number system: 1 jab, 2 cross, 3 lead hook, 4 rear hook,
// 5 lead uppercut, 6 rear uppercut. Defensive moves are written as words.

export const MOVES = {
  1: { name: 'Jab', spoken: 'jab', number: 'one', kind: 'punch' },
  2: { name: 'Cross', spoken: 'cross', number: 'two', kind: 'punch' },
  3: { name: 'Lead hook', spoken: 'hook', number: 'three', kind: 'punch' },
  4: { name: 'Rear hook', spoken: 'rear hook', number: 'four', kind: 'punch' },
  5: { name: 'Lead upper', spoken: 'uppercut', number: 'five', kind: 'punch' },
  6: { name: 'Rear upper', spoken: 'rear uppercut', number: 'six', kind: 'punch' },
  slip: { name: 'Slip', spoken: 'slip', number: 'slip', kind: 'defense', tr: 'kafa kaydırma' },
  roll: { name: 'Roll', spoken: 'roll', number: 'roll', kind: 'defense', tr: 'eğilip altından dönme' },
  pivot: { name: 'Pivot', spoken: 'pivot', number: 'pivot', kind: 'defense', tr: 'ön ayak üstünde dönüş' },
  back: { name: 'Step back', spoken: 'step back', number: 'step back', kind: 'defense', tr: 'geri adım' },
}

export const LEVELS = [
  { id: 'easy', label: 'Kolay' },
  { id: 'medium', label: 'Orta' },
  { id: 'hard', label: 'Zor' },
]
export const LEVEL_RANK = { easy: 0, medium: 1, hard: 2 }
export const levelLabel = (id) => LEVELS.find((l) => l.id === id)?.label ?? id

// Built-in library. Ids are stable so users can switch individual combos off.
const BUILTIN_RAW = [
  ['easy', '1'],
  ['easy', '1-1'],
  ['easy', '1-2'],
  ['easy', '1-1-2'],
  ['easy', '1-2-3'],
  ['easy', '2-3-2'],
  ['easy', '1-6'],
  ['easy', '3-2'],
  ['easy', '1-2-back'],
  ['medium', '1-2-3-2'],
  ['medium', '1-2-5-2'],
  ['medium', '1-6-3-2'],
  ['medium', '3-4-3'],
  ['medium', '1-1-2-3'],
  ['medium', '2-3-2-slip'],
  ['medium', '1-2-roll-2-3'],
  ['medium', '5-6-3-2'],
  ['medium', 'slip-2-3-2'],
  ['hard', '1-2-3-2-roll-2-3-2'],
  ['hard', '1-1-2-slip-2-3'],
  ['hard', '1-6-3-2-pivot'],
  ['hard', '3-3-2-roll-6-3-2'],
  ['hard', '1-2-5-2-3-2'],
  ['hard', 'slip-slip-2-3-2'],
  ['hard', '1-2-roll-3-2-back-1-2'],
  ['hard', '5-2-3-4-3-2'],
]

export const BUILTIN_COMBOS = BUILTIN_RAW.map(([level, text]) => ({
  id: `b:${text}`,
  level,
  moves: text.split('-'),
  builtin: true,
}))

const ALIASES = {
  jab: '1',
  cross: '2',
  hook: '3',
  upper: '5',
  uppercut: '5',
  step: 'back',
  geri: 'back',
}

/**
 * Parse user input like "1-2-slip-2" or "1 2 roll 3".
 * Returns { moves } on success or { error } with a Turkish message.
 */
export function parseCombo(input) {
  const tokens = input
    .toLowerCase()
    .split(/[\s,\-–]+/)
    .map((t) => t.trim())
    .filter(Boolean)
    .map((t) => ALIASES[t] ?? t)

  if (tokens.length === 0) return { error: 'Kombinasyon boş olamaz.' }
  if (tokens.length > 10) return { error: 'En fazla 10 hareket ekleyebilirsin.' }

  const unknown = tokens.filter((t) => !MOVES[t])
  if (unknown.length) {
    return { error: `Tanınmayan hareket: “${unknown[0]}”. 1–6, slip, roll, pivot veya back kullan.` }
  }
  if (!tokens.some((t) => MOVES[t].kind === 'punch')) {
    return { error: 'Kombinasyonda en az bir yumruk olmalı.' }
  }
  return { moves: tokens }
}

export const comboKey = (moves) => moves.join('-')

export const comboNumbers = (moves) =>
  moves.map((m) => (MOVES[m].kind === 'punch' ? m : MOVES[m].name.toUpperCase())).join(' · ')

export const comboNames = (moves) => moves.map((m) => MOVES[m].name).join(' · ')

export function comboSpeech(moves, style) {
  return moves.map((m) => (style === 'numbers' ? MOVES[m].number : MOVES[m].spoken)).join(', ')
}

/** Pool for a workout: chosen level and below, active built-ins plus custom combos. */
export function buildPool({ level, customCombos, disabledIds }) {
  const max = LEVEL_RANK[level] ?? 1
  const disabled = new Set(disabledIds)
  const all = [...BUILTIN_COMBOS, ...customCombos]
  const pool = all.filter((c) => !disabled.has(c.id) && LEVEL_RANK[c.level] <= max)
  // Never return an empty pool: fall back to the plain 1-2.
  return pool.length ? pool : [BUILTIN_COMBOS[2]]
}

/** Random pick that favours the chosen level and avoids repeating the last combo. */
export function pickCombo(pool, level, lastId) {
  const candidates = pool.length > 1 ? pool.filter((c) => c.id !== lastId) : pool
  const weights = candidates.map((c) => (c.level === level ? 3 : 1))
  const total = weights.reduce((a, b) => a + b, 0)
  let r = Math.random() * total
  for (let i = 0; i < candidates.length; i++) {
    r -= weights[i]
    if (r <= 0) return candidates[i]
  }
  return candidates[candidates.length - 1]
}
