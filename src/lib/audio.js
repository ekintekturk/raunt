// All sounds are synthesised with the Web Audio API, so the app ships no audio files.
// Browsers only allow audio after a user gesture: call unlockAudio() from a click handler.

let ctx = null
let master = null
let volume = 0.8

export function unlockAudio() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext
    if (!AC) return null
    ctx = new AC()
    master = ctx.createGain()
    master.gain.value = volume
    master.connect(ctx.destination)
  }
  if (ctx.state === 'suspended') ctx.resume()
  return ctx
}

export function setVolume(v) {
  volume = v
  if (master) master.gain.value = v
}

// A ring bell is a handful of inharmonic sine partials that decay at different speeds.
function strike(t0, base = 760, level = 0.35) {
  const partials = [
    [1, 1, 1.8],
    [2.32, 0.55, 1.2],
    [4.25, 0.3, 0.7],
    [6.8, 0.18, 0.4],
  ]
  for (const [ratio, amp, decay] of partials) {
    const osc = ctx.createOscillator()
    const g = ctx.createGain()
    osc.type = 'sine'
    osc.frequency.value = base * ratio
    g.gain.setValueAtTime(0.0001, t0)
    g.gain.exponentialRampToValueAtTime(level * amp, t0 + 0.005)
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + decay)
    osc.connect(g).connect(master)
    osc.start(t0)
    osc.stop(t0 + decay + 0.05)
  }
}

/** Bell: 1 strike opens a round, 3 strikes close it. */
export function bell(count = 1) {
  if (!unlockAudio()) return
  const t = ctx.currentTime + 0.02
  for (let i = 0; i < count; i++) strike(t + i * 0.32)
}

/** Two wooden knocks: the classic "10 seconds left" clapper. */
export function clapper() {
  if (!unlockAudio()) return
  const t = ctx.currentTime + 0.02
  for (let i = 0; i < 2; i++) knock(t + i * 0.16)
}

function knock(t0) {
  const len = Math.floor(ctx.sampleRate * 0.06)
  const buffer = ctx.createBuffer(1, len, ctx.sampleRate)
  const data = buffer.getChannelData(0)
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 4)
  const src = ctx.createBufferSource()
  src.buffer = buffer
  const filter = ctx.createBiquadFilter()
  filter.type = 'bandpass'
  filter.frequency.value = 1700
  filter.Q.value = 4
  const g = ctx.createGain()
  g.gain.value = 1.6
  src.connect(filter).connect(g).connect(master)
  src.start(t0)
}

/** Short beep for the 3-2-1 countdown before a round. */
export function beep(freq = 880, dur = 0.12) {
  if (!unlockAudio()) return
  const t = ctx.currentTime + 0.01
  const osc = ctx.createOscillator()
  const g = ctx.createGain()
  osc.type = 'triangle'
  osc.frequency.value = freq
  g.gain.setValueAtTime(0.0001, t)
  g.gain.exponentialRampToValueAtTime(0.4, t + 0.01)
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur)
  osc.connect(g).connect(master)
  osc.start(t)
  osc.stop(t + dur + 0.02)
}

// ---- Speech ----

let cachedVoice = null

function pickVoice() {
  if (cachedVoice) return cachedVoice
  const voices = window.speechSynthesis?.getVoices() ?? []
  cachedVoice =
    voices.find((v) => v.lang === 'en-US' && /google|samantha|alex/i.test(v.name)) ||
    voices.find((v) => v.lang?.startsWith('en')) ||
    null
  return cachedVoice
}

if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
  window.speechSynthesis.onvoiceschanged = () => {
    cachedVoice = null
    pickVoice()
  }
}

export const speechSupported = () => typeof window !== 'undefined' && 'speechSynthesis' in window

export function speak(text, { rate = 1.1 } = {}) {
  if (!speechSupported()) return
  const synth = window.speechSynthesis
  synth.cancel()
  const u = new SpeechSynthesisUtterance(text)
  u.lang = 'en-US'
  u.rate = rate
  u.volume = Math.min(1, volume + 0.2)
  const voice = pickVoice()
  if (voice) u.voice = voice
  synth.speak(u)
}

export function stopSpeech() {
  if (speechSupported()) window.speechSynthesis.cancel()
}
