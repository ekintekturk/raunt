import { useMemo, useState } from 'react'
import { lastSevenDays, streaks, totals } from '../lib/stats'
import { dayKey, durationLabel, formatDate, formatTime, mmss } from '../lib/format'
import { levelLabel } from '../lib/combos'
import { Button, Card, LevelBadge, SectionTitle } from '../components/ui'
import { EffortPicker } from '../components/SessionSummary'
import { effortLabel } from '../lib/effort'

export default function History({ sessions, setSessions, onGoTrain }) {
  const [editingId, setEditingId] = useState(null)
  const sorted = useMemo(() => [...sessions].sort((a, b) => b.date.localeCompare(a.date)), [sessions])
  const t = totals(sessions)
  const s = streaks(sessions)
  const week = lastSevenDays(sessions)
  const weekRounds = week.reduce((a, d) => a + d.rounds, 0)

  const update = (id, patch) => setSessions((list) => list.map((x) => (x.id === id ? { ...x, ...patch } : x)))
  const remove = (id) => setSessions((list) => list.filter((x) => x.id !== id))

  if (sessions.length === 0) {
    return (
      <div className="mx-auto max-w-md px-4 pt-16 text-center">
        <p className="font-display text-6xl tracking-wide text-line">0 round</p>
        <h2 className="mt-4 text-lg font-semibold">Günlük boş</h2>
        <p className="mt-2 text-sm text-dust">
          Bir antrenmanı bitirip “Günlüğe kaydet”e bastığında burada görünür. Seri, haftalık grafik ve toplamlar da buradan
          hesaplanır.
        </p>
        <Button variant="primary" className="mt-6" onClick={onGoTrain}>
          İlk antrenmanı başlat
        </Button>
      </div>
    )
  }

  // Group sessions by calendar day for the list.
  const groups = []
  for (const session of sorted) {
    const key = dayKey(session.date)
    const last = groups[groups.length - 1]
    if (last?.key === key) last.items.push(session)
    else groups.push({ key, label: formatDate(session.date), items: [session] })
  }

  return (
    <div className="mx-auto max-w-3xl space-y-6 px-4 pt-6 pb-12">
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        <BigStat value={s.current} unit="gün" label="Güncel seri" accent={s.current > 0} />
        <BigStat value={s.best} unit="gün" label="En uzun seri" />
        <BigStat value={t.rounds} unit="round" label={`${t.sessions} antrenmanda`} />
        <BigStat value={Math.round(t.workSec / 60)} unit="dk" label="Toplam çalışma" />
      </div>

      <Card>
        <SectionTitle hint={`${weekRounds} round`}>Son 7 gün</SectionTitle>
        <WeekChart days={week} />
      </Card>

      {groups.map((g) => (
        <section key={g.key}>
          <SectionTitle>{g.label}</SectionTitle>
          <ul className="space-y-2">
            {g.items.map((x) =>
              editingId === x.id ? (
                <EditRow
                  key={x.id}
                  session={x}
                  onSave={(patch) => {
                    update(x.id, patch)
                    setEditingId(null)
                  }}
                  onCancel={() => setEditingId(null)}
                />
              ) : (
                <SessionRow key={x.id} session={x} onEdit={() => setEditingId(x.id)} onDelete={() => remove(x.id)} />
              ),
            )}
          </ul>
        </section>
      ))}
    </div>
  )
}

function BigStat({ value, unit, label, accent }) {
  return (
    <div className="rounded-2xl border border-line bg-canvas px-4 py-4">
      <div className="flex items-baseline gap-1.5">
        <span className={`font-display text-5xl leading-none tracking-wide ${accent ? 'text-work' : ''}`}>{value}</span>
        <span className="text-sm text-dust">{unit}</span>
      </div>
      <div className="mt-1 text-xs text-dust">{label}</div>
    </div>
  )
}

function WeekChart({ days }) {
  const max = Math.max(6, ...days.map((d) => d.rounds))
  return (
    <div className="flex h-36 items-end gap-2" role="img" aria-label={days.map((d) => `${d.label}: ${d.rounds} round`).join(', ')}>
      {days.map((d) => (
        <div key={d.key} className="flex h-full flex-1 flex-col items-center justify-end gap-1.5">
          <span className="text-xs text-dust tabular">{d.rounds || ''}</span>
          <div
            className={`w-full max-w-10 rounded-t-md ${d.rounds ? (d.isToday ? 'bg-work' : 'bg-bone/80') : 'bg-line'}`}
            style={{ height: d.rounds ? `${(d.rounds / max) * 100}%` : '3px' }}
          />
          <span className={`text-xs capitalize ${d.isToday ? 'font-semibold text-bone' : 'text-dust'}`}>{d.label}</span>
        </div>
      ))}
    </div>
  )
}

function SessionRow({ session: x, onEdit, onDelete }) {
  const [confirm, setConfirm] = useState(false)
  return (
    <li className="rounded-2xl border border-line bg-canvas px-4 py-3">
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
        <span className="font-display text-3xl leading-none tracking-wide">
          {x.roundsCompleted}
          <span className="text-dust">/{x.roundsPlanned}</span>
        </span>
        <div className="min-w-0 flex-1 text-sm">
          <div>
            {x.roundsPlanned} × {mmss(x.roundSec)} · {durationLabel(x.workSec)} çalışma
          </div>
          <div className="text-xs text-dust">
            {formatTime(x.date)} · {x.combosCalled} kombo
            {x.effort ? ` · zorluk ${x.effort}/10 (${effortLabel(x.effort).toLowerCase()})` : ''}
          </div>
        </div>
        <LevelBadge level={x.level}>{levelLabel(x.level)}</LevelBadge>
        <div className="flex gap-1">
          {confirm ? (
            <>
              <Button variant="danger" className="px-2.5 py-1.5" onClick={onDelete}>
                Evet, sil
              </Button>
              <Button variant="quiet" className="px-2.5 py-1.5" onClick={() => setConfirm(false)}>
                Vazgeç
              </Button>
            </>
          ) : (
            <>
              <Button variant="quiet" className="px-2.5 py-1.5" onClick={onEdit}>
                Düzenle
              </Button>
              <Button variant="quiet" className="px-2.5 py-1.5" onClick={() => setConfirm(true)}>
                Sil
              </Button>
            </>
          )}
        </div>
      </div>
      {x.note && <p className="mt-2 border-l-2 border-line pl-3 text-sm text-dust">{x.note}</p>}
    </li>
  )
}

function EditRow({ session, onSave, onCancel }) {
  const [effort, setEffort] = useState(session.effort)
  const [note, setNote] = useState(session.note ?? '')
  return (
    <li className="space-y-3 rounded-2xl border border-bone/40 bg-canvas p-4">
      <EffortPicker value={effort} onChange={setEffort} />
      <textarea
        rows={2}
        maxLength={280}
        value={note}
        onChange={(e) => setNote(e.target.value)}
        aria-label="Not"
        placeholder="Not ekle"
        className="w-full resize-none rounded-xl border border-line bg-ink px-3 py-2 text-sm placeholder:text-dust/60 focus:border-dust focus:outline-none"
      />
      <div className="flex justify-end gap-2">
        <Button variant="quiet" onClick={onCancel}>
          Vazgeç
        </Button>
        <Button variant="primary" onClick={() => onSave({ effort, note: note.trim() })}>
          Kaydet
        </Button>
      </div>
    </li>
  )
}
