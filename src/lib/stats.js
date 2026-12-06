import { dayKey } from './format'

function addDays(date, n) {
  const d = new Date(date)
  d.setDate(d.getDate() + n)
  return d
}

/**
 * Streaks count calendar days with at least one session.
 * The current streak stays alive until the end of today, so not having trained yet
 * today does not reset yesterday's streak.
 */
export function streaks(sessions, today = new Date()) {
  const days = new Set(sessions.map((s) => dayKey(s.date)))
  if (days.size === 0) return { current: 0, best: 0 }

  let current = 0
  let cursor = days.has(dayKey(today)) ? today : addDays(today, -1)
  while (days.has(dayKey(cursor))) {
    current++
    cursor = addDays(cursor, -1)
  }

  const sorted = [...days].sort()
  let best = 1
  let run = 1
  for (let i = 1; i < sorted.length; i++) {
    const prevNext = dayKey(addDays(new Date(`${sorted[i - 1]}T12:00:00`), 1))
    run = prevNext === sorted[i] ? run + 1 : 1
    best = Math.max(best, run)
  }
  return { current, best: Math.max(best, current) }
}

export function totals(sessions) {
  return sessions.reduce(
    (acc, s) => ({
      sessions: acc.sessions + 1,
      rounds: acc.rounds + s.roundsCompleted,
      workSec: acc.workSec + s.workSec,
      combos: acc.combos + (s.combosCalled ?? 0),
    }),
    { sessions: 0, rounds: 0, workSec: 0, combos: 0 },
  )
}

const shortDay = new Intl.DateTimeFormat('tr-TR', { weekday: 'short' })

/** Rounds per day for the last 7 days, oldest first. */
export function lastSevenDays(sessions, today = new Date()) {
  const byDay = {}
  for (const s of sessions) {
    const k = dayKey(s.date)
    byDay[k] = (byDay[k] ?? 0) + s.roundsCompleted
  }
  return Array.from({ length: 7 }, (_, i) => {
    const d = addDays(today, i - 6)
    return { key: dayKey(d), label: shortDay.format(d), rounds: byDay[dayKey(d)] ?? 0, isToday: i === 6 }
  })
}
