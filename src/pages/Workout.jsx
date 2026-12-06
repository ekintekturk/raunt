import { useEffect, useMemo, useRef, useState } from 'react'
import { useWorkout } from '../hooks/useWorkout'
import { useWakeLock } from '../hooks/useWakeLock'
import { bell, beep, clapper, setVolume, speak, stopSpeech, unlockAudio } from '../lib/audio'
import { buildPool, comboNames, comboNumbers, comboSpeech, levelLabel, pickCombo } from '../lib/combos'
import { CALL_PACES, PRESETS, presetMatches } from '../lib/settings'
import { durationLabel, mmss } from '../lib/format'
import { Button } from '../components/ui'
import SessionSummary from '../components/SessionSummary'

const PHASE_UI = {
  prep: { label: 'Hazırlan', color: 'text-prep', bar: 'bg-prep', glow: 'from-prep/20' },
  work: { label: 'Round', color: 'text-work', bar: 'bg-work', glow: 'from-work/25' },
  rest: { label: 'Dinlen', color: 'text-rest', bar: 'bg-rest', glow: 'from-rest/20' },
}

const REST_TIPS = [
  'Burnundan derin nefes al, omuzlarını gevşet.',
  'Son round’da gardın düştü mü? Bu round çeneni koru.',
  'Jab’ı geri çekmeyi unutma: attığın hızda geri gelsin.',
  'Ayakların hareketli kalsın, topuklara basma.',
  'Her kombinasyondan sonra kafayı hattan çıkar.',
]

const randomBetween = ([min, max]) => min + Math.random() * (max - min)

export default function Workout({ settings, setSettings, customCombos, disabledIds, onSave, streak, onActiveChange }) {
  const [combo, setCombo] = useState(null) // { combo, n } — n re-triggers the pop-in animation
  const [summary, setSummary] = useState(null)
  const [tip, setTip] = useState(REST_TIPS[0])

  const pool = useMemo(
    () => buildPool({ level: settings.level, customCombos, disabledIds }),
    [settings.level, customCombos, disabledIds],
  )
  const paceRange = CALL_PACES.find((p) => p.id === settings.callPace)?.range ?? null

  const nextCallAtRef = useRef(null)
  const lastComboIdRef = useRef(null)
  const combosCalledRef = useRef(0)

  const callCombo = () => {
    const next = pickCombo(pool, settings.level, lastComboIdRef.current)
    lastComboIdRef.current = next.id
    combosCalledRef.current++
    setCombo((prev) => ({ combo: next, n: (prev?.n ?? 0) + 1 }))
    if (settings.voice) speak(comboSpeech(next.moves, settings.callStyle), { rate: settings.speechRate })
  }

  const workout = useWorkout(settings, {
    onPhaseStart(phase) {
      nextCallAtRef.current = null
      setCombo(null)
      if (phase.type === 'work') {
        bell(1)
        if (settings.voice) speak(phase.round === settings.rounds && settings.rounds > 1 ? 'Last round' : `Round ${phase.round}`)
      } else if (phase.type === 'rest') {
        setTip(REST_TIPS[Math.floor(Math.random() * REST_TIPS.length)])
      } else if (phase.type === 'prep' && settings.voice) {
        speak('Get ready')
      }
    },
    onPhaseEnd(phase) {
      if (phase.type === 'work') bell(3)
    },
    onSecond(phase, sec) {
      if (phase.type === 'work' && settings.warnSec > 0 && sec === settings.warnSec && phase.duration > settings.warnSec) {
        clapper()
      }
      if (phase.type !== 'work' && sec >= 1 && sec <= 3) beep(sec === 1 ? 990 : 660)
    },
    onTick(phase, msLeft) {
      if (phase.type !== 'work' || !paceRange) return
      const now = performance.now()
      // First call of a round (or after resuming) waits a moment so the bell/voice can finish.
      if (nextCallAtRef.current === null) {
        nextCallAtRef.current = now + 1800
        return
      }
      if (now >= nextCallAtRef.current) {
        if (msLeft > 2000) callCombo()
        nextCallAtRef.current = now + randomBetween(paceRange) * 1000
      }
    },
    onFinish(result) {
      stopSpeech()
      setCombo(null)
      if (result.workSec < 20) {
        // Too short to be worth logging: go straight back to the start screen.
        workout.reset()
        return
      }
      setSummary({
        ...result,
        combosCalled: combosCalledRef.current,
        level: settings.level,
        roundSec: settings.roundSec,
        restSec: settings.restSec,
      })
    },
  })

  const { status, phase } = workout
  const active = status === 'running' || status === 'paused'
  useWakeLock(status === 'running')

  useEffect(() => onActiveChange(active), [active, onActiveChange])

  const begin = () => {
    unlockAudio()
    setVolume(settings.volume)
    combosCalledRef.current = 0
    lastComboIdRef.current = null
    workout.start()
  }

  const togglePause = () => {
    if (status === 'running') {
      workout.pause()
      stopSpeech()
      nextCallAtRef.current = null
    } else if (status === 'paused') {
      unlockAudio()
      workout.resume()
    }
  }

  // Space bar: start / pause / resume.
  useEffect(() => {
    const onKey = (e) => {
      if (e.code !== 'Space' || summary) return
      if (['INPUT', 'TEXTAREA', 'BUTTON', 'SELECT'].includes(e.target.tagName)) return
      e.preventDefault()
      if (status === 'idle') begin()
      else togglePause()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  })

  const closeSummary = (session) => {
    if (session) onSave(session)
    setSummary(null)
    workout.reset()
  }

  if (!active && status !== 'finished') {
    return (
      <IdleScreen
        settings={settings}
        setSettings={setSettings}
        totalSec={workout.totalSec}
        poolSize={pool.length}
        streak={streak}
        onStart={begin}
      />
    )
  }

  const ui = PHASE_UI[phase?.type ?? 'work']
  const seconds = Math.ceil(workout.remainingMs / 1000)
  const isLastSeconds = phase?.type === 'work' && settings.warnSec > 0 && seconds <= settings.warnSec

  return (
    <div className="relative">
      <div
        className={`pointer-events-none fixed inset-0 -z-10 bg-gradient-to-b ${ui.glow} to-transparent to-60% transition-colors duration-700`}
      />

      <div className="mx-auto flex max-w-3xl flex-col items-center px-4 pt-4 pb-10 text-center">
        <RoundDots total={settings.rounds} phase={phase} status={status} />

        <p className={`mt-6 mb-3 font-display text-3xl tracking-[0.2em] sm:text-4xl ${ui.color}`} aria-live="polite">
          {phase?.type === 'work' ? `Round ${phase.round} / ${settings.rounds}` : ui.label}
          {status === 'paused' && <span className="ml-3 text-dust">· Durdu</span>}
        </p>

        <div
          className={`tabular font-display leading-[0.85] tracking-tight transition-colors ${
            isLastSeconds ? 'text-work' : 'text-bone'
          } ${status === 'paused' ? 'opacity-40' : ''}`}
          style={{ fontSize: 'clamp(7rem, 30vw, 17rem)' }}
          role="timer"
          aria-label={`Kalan süre ${mmss(seconds)}`}
        >
          {mmss(seconds)}
        </div>

        <div className="mt-2 h-1.5 w-full max-w-xl overflow-hidden rounded-full bg-panel">
          <div className={`h-full ${ui.bar} transition-[width] duration-100 ease-linear`} style={{ width: `${workout.progress * 100}%` }} />
        </div>

        <div className="mt-8 flex min-h-[9.5rem] w-full max-w-xl flex-col items-center justify-center rounded-3xl border border-line bg-canvas/80 px-6 py-5">
          {phase?.type === 'work' && combo && (
            <div key={combo.n} className="combo-in">
              <p className="font-display text-5xl tracking-[0.08em] sm:text-6xl">{comboNumbers(combo.combo.moves)}</p>
              <p className="mt-2 text-sm text-dust">{comboNames(combo.combo.moves)}</p>
            </div>
          )}
          {phase?.type === 'work' && !combo && (
            <p className="text-dust">{paceRange ? 'Kombinasyon geliyor…' : 'Serbest çalış: kombinasyon okuma kapalı.'}</p>
          )}
          {phase?.type === 'rest' && (
            <>
              <p className="text-xs uppercase tracking-[0.2em] text-dust">Sıradaki: Round {phase.round + 1}</p>
              <p className="mt-2 text-lg">{tip}</p>
            </>
          )}
          {phase?.type === 'prep' && <p className="text-lg">Gardını al. İlk zil geliyor.</p>}
        </div>

        <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
          <Button variant="primary" className="min-w-36 py-3.5 text-base" onClick={togglePause}>
            {status === 'paused' ? 'Devam et' : 'Duraklat'}
          </Button>
          {phase?.type !== 'work' && (
            <Button onClick={workout.skip} className="py-3.5">
              {phase?.type === 'prep' ? 'Hemen başla' : 'Dinlenmeyi atla'}
            </Button>
          )}
          <Button variant="quiet" className="py-3.5" onClick={workout.stop}>
            Bitir
          </Button>
        </div>
        <p className="mt-4 hidden text-xs text-dust sm:block">Boşluk tuşu: duraklat / devam</p>
      </div>

      {summary && <SessionSummary summary={summary} onClose={closeSummary} />}
    </div>
  )
}

function RoundDots({ total, phase, status }) {
  const current = phase?.round ?? 1
  return (
    <div className="flex flex-wrap justify-center gap-1.5" aria-hidden="true">
      {Array.from({ length: total }, (_, i) => {
        const r = i + 1
        const done = r < current || (r === current && phase?.type === 'rest') || status === 'finished'
        const now = r === current && phase?.type === 'work' && status !== 'finished'
        return (
          <span
            key={r}
            className={`h-2 rounded-full transition-all ${
              now ? 'w-8 bg-work' : done ? 'w-2 bg-bone' : 'w-2 bg-line'
            }`}
          />
        )
      })}
    </div>
  )
}

function IdleScreen({ settings, setSettings, totalSec, poolSize, streak, onStart }) {
  const pace = CALL_PACES.find((p) => p.id === settings.callPace)
  return (
    <div className="mx-auto max-w-3xl px-4 pt-6 pb-12">
      <div className="text-center">
        <p className="text-xs uppercase tracking-[0.25em] text-dust">Bugünkü antrenman</p>
        <div className="tabular mt-2 font-display leading-none" style={{ fontSize: 'clamp(5rem, 22vw, 11rem)' }}>
          {settings.rounds} <span className="text-work">×</span> {mmss(settings.roundSec)}
        </div>
        <p className="mt-3 text-dust">
          {durationLabel(settings.restSec)} dinlenme · toplam {Math.max(1, Math.round(totalSec / 60))} dk ·{' '}
          {levelLabel(settings.level)} seviye
        </p>
      </div>

      <div className="mt-8 grid grid-cols-2 gap-2 sm:grid-cols-4">
        {PRESETS.map((p) => {
          const on = presetMatches(settings, p)
          return (
            <button
              key={p.id}
              type="button"
              aria-pressed={on}
              onClick={() => setSettings((s) => ({ ...s, ...p.values }))}
              className={`rounded-2xl border px-4 py-3 text-left transition ${
                on ? 'border-bone bg-bone text-ink' : 'border-line bg-canvas hover:border-dust'
              }`}
            >
              <span className="block text-sm font-semibold">{p.label}</span>
              <span className={`block text-xs ${on ? 'text-ink/70' : 'text-dust'}`}>{p.hint}</span>
            </button>
          )
        })}
      </div>

      <div className="mt-10 flex justify-center">
        <button
          type="button"
          onClick={onStart}
          className="group relative grid h-44 w-44 place-items-center rounded-full bg-work text-ink shadow-[0_0_80px_-10px] shadow-work/60 transition hover:scale-[1.03] active:scale-95 focus-visible:outline-4 focus-visible:outline-offset-4 focus-visible:outline-bone"
        >
          <span className="font-display text-5xl tracking-[0.12em]">Başla</span>
          <span className="absolute inset-0 rounded-full border-2 border-work/50 group-hover:animate-ping" aria-hidden="true" />
        </button>
      </div>
      <p className="mt-4 hidden text-center text-xs text-dust sm:block">veya boşluk tuşuna bas</p>

      <div className="mt-10 grid grid-cols-3 divide-x divide-line rounded-2xl border border-line bg-canvas text-center">
        <Stat value={streak} label="günlük seri" />
        <Stat value={poolSize} label="aktif kombo" />
        <Stat value={pace?.label ?? '—'} label={settings.voice ? 'sesli okuma' : 'ses kapalı'} />
      </div>
    </div>
  )
}

function Stat({ value, label }) {
  return (
    <div className="px-2 py-4">
      <div className="font-display text-3xl tracking-wide">{value}</div>
      <div className="text-xs text-dust">{label}</div>
    </div>
  )
}
