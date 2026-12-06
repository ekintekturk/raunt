import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'

export function buildPhases({ rounds, roundSec, restSec, prepSec }) {
  const phases = []
  if (prepSec > 0) phases.push({ type: 'prep', duration: prepSec, round: 1 })
  for (let r = 1; r <= rounds; r++) {
    phases.push({ type: 'work', duration: roundSec, round: r })
    if (r < rounds && restSec > 0) phases.push({ type: 'rest', duration: restSec, round: r })
  }
  return phases
}

const TICK_MS = 100

/**
 * Round timer engine.
 *
 * Time is measured against an absolute end timestamp instead of counting ticks,
 * so the clock does not drift when the browser delays setInterval (busy tab, background tab).
 * When a phase ends, the next one starts from the previous end time, not from "now",
 * which keeps the whole workout length exact.
 *
 * handlers (all optional, read through a ref so they can change every render):
 *   onPhaseStart(phase)        a new phase began
 *   onPhaseEnd(phase)          a phase ran to completion
 *   onSecond(phase, secLeft)   the displayed second changed
 *   onTick(phase, msLeft)      every tick while running
 *   onFinish(summary)          the last round ended or stop() was called
 */
export function useWorkout(config, handlers) {
  const phases = useMemo(
    () => buildPhases(config),
    [config.rounds, config.roundSec, config.restSec, config.prepSec], // eslint-disable-line react-hooks/exhaustive-deps
  )

  const [status, setStatus] = useState('idle') // idle | running | paused | finished
  const [phaseIndex, setPhaseIndex] = useState(0)
  const [remainingMs, setRemainingMs] = useState(0)

  const handlersRef = useRef(handlers)
  useLayoutEffect(() => {
    handlersRef.current = handlers
  })

  const endAtRef = useRef(0)
  const remainingRef = useRef(0)
  const indexRef = useRef(0)
  const lastSecondRef = useRef(null)
  const workDoneMsRef = useRef(0)
  const roundsDoneRef = useRef(0)
  // Guards against a stray interval tick that fires after pause/finish but before React re-renders.
  const runningRef = useRef(false)

  const summary = useCallback(
    (finishedAll) => {
      const phase = phases[indexRef.current]
      let workMs = workDoneMsRef.current
      // Include the unfinished part of the current round when the user stops early.
      if (!finishedAll && phase?.type === 'work') workMs += phase.duration * 1000 - remainingRef.current
      return {
        roundsCompleted: roundsDoneRef.current,
        roundsPlanned: config.rounds,
        workSec: Math.round(workMs / 1000),
        finishedAll,
      }
    },
    [phases, config.rounds],
  )

  const finish = useCallback(
    (finishedAll) => {
      runningRef.current = false
      setStatus('finished')
      handlersRef.current.onFinish?.(summary(finishedAll))
    },
    [summary],
  )

  const tick = useCallback(() => {
    if (!runningRef.current) return
    const now = performance.now()
    let idx = indexRef.current
    let rem = endAtRef.current - now

    while (rem <= 0) {
      const done = phases[idx]
      if (done.type === 'work') {
        workDoneMsRef.current += done.duration * 1000
        roundsDoneRef.current = done.round
      }
      handlersRef.current.onPhaseEnd?.(done)

      idx++
      if (idx >= phases.length) {
        remainingRef.current = 0
        setRemainingMs(0)
        finish(true)
        return
      }
      endAtRef.current += phases[idx].duration * 1000
      rem = endAtRef.current - now
      indexRef.current = idx
      lastSecondRef.current = null
      setPhaseIndex(idx)
      handlersRef.current.onPhaseStart?.(phases[idx])
    }

    remainingRef.current = rem
    setRemainingMs(rem)
    const sec = Math.ceil(rem / 1000)
    if (sec !== lastSecondRef.current) {
      lastSecondRef.current = sec
      handlersRef.current.onSecond?.(phases[idx], sec)
    }
    handlersRef.current.onTick?.(phases[idx], rem)
  }, [phases, finish])

  useEffect(() => {
    if (status !== 'running') return
    const id = setInterval(tick, TICK_MS)
    return () => clearInterval(id)
  }, [status, tick])

  const start = useCallback(() => {
    if (!phases.length) return
    indexRef.current = 0
    workDoneMsRef.current = 0
    roundsDoneRef.current = 0
    lastSecondRef.current = null
    const first = phases[0]
    endAtRef.current = performance.now() + first.duration * 1000
    remainingRef.current = first.duration * 1000
    setPhaseIndex(0)
    setRemainingMs(first.duration * 1000)
    runningRef.current = true
    setStatus('running')
    handlersRef.current.onPhaseStart?.(first)
  }, [phases])

  const pause = useCallback(() => {
    if (status !== 'running') return
    remainingRef.current = endAtRef.current - performance.now()
    runningRef.current = false
    setStatus('paused')
  }, [status])

  const resume = useCallback(() => {
    if (status !== 'paused') return
    endAtRef.current = performance.now() + remainingRef.current
    runningRef.current = true
    setStatus('running')
  }, [status])

  /** Skip the current prep or rest phase. Rounds themselves cannot be skipped. */
  const skip = useCallback(() => {
    const phase = phases[indexRef.current]
    if (!phase || phase.type === 'work') return
    if (status === 'paused') {
      remainingRef.current = 0
      endAtRef.current = performance.now()
      runningRef.current = true
      setStatus('running')
    } else {
      endAtRef.current = performance.now()
    }
  }, [phases, status])

  const stop = useCallback(() => {
    if (status === 'running') remainingRef.current = endAtRef.current - performance.now()
    finish(false)
  }, [status, finish])

  const reset = useCallback(() => {
    runningRef.current = false
    setStatus('idle')
    setPhaseIndex(0)
  }, [])

  const phase = phases[phaseIndex]
  const shownMs = status === 'idle' ? (phases[0]?.duration ?? 0) * 1000 : remainingMs

  return {
    phases,
    phase,
    phaseIndex,
    status,
    remainingMs: shownMs,
    progress: phase ? 1 - shownMs / (phase.duration * 1000) : 0,
    totalSec: phases.reduce((a, p) => a + p.duration, 0),
    start,
    pause,
    resume,
    skip,
    stop,
    reset,
  }
}
