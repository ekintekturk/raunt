import { useState } from 'react'
import { Button, Modal } from './ui'
import { durationLabel } from '../lib/format'
import { uid } from '../lib/format'
import { effortLabel } from '../lib/effort'

export function EffortPicker({ value, onChange }) {
  return (
    <div>
      <div className="grid grid-cols-10 gap-1" role="radiogroup" aria-label="Zorluk (1-10)">
        {Array.from({ length: 10 }, (_, i) => i + 1).map((n) => (
          <button
            key={n}
            type="button"
            role="radio"
            aria-checked={value === n}
            onClick={() => onChange(n)}
            className={`h-9 rounded-lg text-sm font-semibold transition ${
              value === n ? 'bg-work text-ink' : n <= (value ?? 0) ? 'bg-work/25 text-bone' : 'bg-panel text-dust hover:bg-line'
            }`}
          >
            {n}
          </button>
        ))}
      </div>
      <p className="mt-1.5 h-4 text-xs text-dust">{value ? effortLabel(value) : 'Ne kadar zorladı?'}</p>
    </div>
  )
}

export default function SessionSummary({ summary, onClose }) {
  const [effort, setEffort] = useState(null)
  const [note, setNote] = useState('')

  const save = () =>
    onClose({
      id: uid(),
      date: new Date().toISOString(),
      roundsCompleted: summary.roundsCompleted,
      roundsPlanned: summary.roundsPlanned,
      roundSec: summary.roundSec,
      restSec: summary.restSec,
      workSec: summary.workSec,
      combosCalled: summary.combosCalled,
      level: summary.level,
      effort,
      note: note.trim(),
    })

  return (
    <Modal title={summary.finishedAll ? 'Antrenman bitti' : 'Erken bitirdin'} onClose={() => onClose(null)}>
      <div className="grid grid-cols-3 gap-2 text-center">
        <Box value={`${summary.roundsCompleted}/${summary.roundsPlanned}`} label="round" />
        <Box value={durationLabel(summary.workSec)} label="çalışma" />
        <Box value={summary.combosCalled} label="kombo" />
      </div>

      <label className="mt-5 block text-sm font-medium">Zorluk</label>
      <div className="mt-2">
        <EffortPicker value={effort} onChange={setEffort} />
      </div>

      <label htmlFor="session-note" className="mt-4 block text-sm font-medium">
        Not <span className="font-normal text-dust">(isteğe bağlı)</span>
      </label>
      <textarea
        id="session-note"
        rows={2}
        maxLength={280}
        value={note}
        onChange={(e) => setNote(e.target.value)}
        placeholder="Örn. sol hook’ta dirsek açılıyor"
        className="mt-2 w-full resize-none rounded-xl border border-line bg-ink px-3 py-2 text-sm placeholder:text-dust/60 focus:border-dust focus:outline-none"
      />

      <div className="mt-5 flex gap-2">
        <Button variant="quiet" className="flex-1" onClick={() => onClose(null)}>
          Kaydetme
        </Button>
        <Button variant="primary" className="flex-[2]" onClick={save}>
          Günlüğe kaydet
        </Button>
      </div>
    </Modal>
  )
}

function Box({ value, label }) {
  return (
    <div className="rounded-xl bg-ink px-2 py-3">
      <div className="font-display text-2xl leading-none tracking-wide">{value}</div>
      <div className="mt-1 text-xs text-dust">{label}</div>
    </div>
  )
}
