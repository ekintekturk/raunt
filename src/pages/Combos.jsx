import { useState } from 'react'
import { BUILTIN_COMBOS, LEVELS, MOVES, comboKey, comboNames, comboNumbers, comboSpeech, levelLabel, parseCombo } from '../lib/combos'
import { speak, unlockAudio } from '../lib/audio'
import { uid } from '../lib/format'
import { Button, Card, LevelBadge, Segmented, SectionTitle } from '../components/ui'

export default function Combos({ customCombos, setCustomCombos, disabledIds, setDisabledIds, callStyle }) {
  const [editingId, setEditingId] = useState(null)

  const toggle = (id) =>
    setDisabledIds((ids) => (ids.includes(id) ? ids.filter((x) => x !== id) : [...ids, id]))

  const preview = (moves) => {
    unlockAudio()
    speak(comboSpeech(moves, callStyle))
  }

  const saveCombo = (combo) => {
    setCustomCombos((list) =>
      list.some((c) => c.id === combo.id) ? list.map((c) => (c.id === combo.id ? combo : c)) : [combo, ...list],
    )
    setEditingId(null)
  }

  const remove = (id) => {
    setCustomCombos((list) => list.filter((c) => c.id !== id))
    setDisabledIds((ids) => ids.filter((x) => x !== id))
  }

  const existingKeys = new Set([...BUILTIN_COMBOS, ...customCombos].map((c) => comboKey(c.moves)))

  return (
    <div className="mx-auto max-w-3xl space-y-6 px-4 pt-6 pb-12">
      <Legend />

      <Card>
        <SectionTitle>Yeni kombinasyon</SectionTitle>
        <ComboForm onSave={saveCombo} existingKeys={existingKeys} />
      </Card>

      <section>
        <SectionTitle hint={`${customCombos.length} adet`}>Benim kombinasyonlarım</SectionTitle>
        {customCombos.length === 0 ? (
          <p className="rounded-2xl border border-dashed border-line px-5 py-6 text-center text-sm text-dust">
            Henüz eklemedin. Hocanın sık verdiği kombinasyonları buraya yaz, antrenmanda onlar da okunsun.
          </p>
        ) : (
          <ul className="space-y-2">
            {customCombos.map((c) =>
              editingId === c.id ? (
                <li key={c.id} className="rounded-2xl border border-bone/40 bg-canvas p-4">
                  <ComboForm
                    initial={c}
                    existingKeys={existingKeys}
                    onSave={saveCombo}
                    onCancel={() => setEditingId(null)}
                  />
                </li>
              ) : (
                <ComboRow
                  key={c.id}
                  combo={c}
                  enabled={!disabledIds.includes(c.id)}
                  onToggle={() => toggle(c.id)}
                  onPreview={() => preview(c.moves)}
                  actions={
                    <>
                      <Button variant="quiet" className="px-2.5 py-1.5" onClick={() => setEditingId(c.id)}>
                        Düzenle
                      </Button>
                      <DeleteButton onConfirm={() => remove(c.id)} />
                    </>
                  }
                />
              ),
            )}
          </ul>
        )}
      </section>

      {LEVELS.map((level) => {
        const list = BUILTIN_COMBOS.filter((c) => c.level === level.id)
        const on = list.filter((c) => !disabledIds.includes(c.id)).length
        return (
          <section key={level.id}>
            <SectionTitle hint={`${on}/${list.length} aktif`}>Hazır · {level.label}</SectionTitle>
            <ul className="space-y-2">
              {list.map((c) => (
                <ComboRow
                  key={c.id}
                  combo={c}
                  enabled={!disabledIds.includes(c.id)}
                  onToggle={() => toggle(c.id)}
                  onPreview={() => preview(c.moves)}
                />
              ))}
            </ul>
          </section>
        )
      })}
    </div>
  )
}

function ComboRow({ combo, enabled, onToggle, onPreview, actions }) {
  return (
    <li
      className={`flex flex-wrap items-center gap-3 rounded-2xl border border-line bg-canvas px-4 py-3 transition ${
        enabled ? '' : 'opacity-45'
      }`}
    >
      <label className="flex cursor-pointer items-center" title={enabled ? 'Antrenmanda okunur' : 'Kapalı'}>
        <input type="checkbox" checked={enabled} onChange={onToggle} className="peer sr-only" />
        <span className="relative h-6 w-10 rounded-full bg-line transition peer-checked:bg-rest peer-focus-visible:outline-2 peer-focus-visible:outline-bone after:absolute after:top-1 after:left-1 after:h-4 after:w-4 after:rounded-full after:bg-bone after:transition peer-checked:after:translate-x-4" />
        <span className="sr-only">{comboNumbers(combo.moves)} aktif</span>
      </label>
      <div className="min-w-0 flex-1">
        <div className="font-display text-2xl leading-tight tracking-wider">{comboNumbers(combo.moves)}</div>
        <div className="truncate text-xs text-dust">{comboNames(combo.moves)}</div>
      </div>
      <LevelBadge level={combo.level}>{levelLabel(combo.level)}</LevelBadge>
      <div className="flex items-center gap-1">
        <Button variant="quiet" className="px-2.5 py-1.5" onClick={onPreview} aria-label="Sesli dinle">
          <SpeakerIcon />
        </Button>
        {actions}
      </div>
    </li>
  )
}

function DeleteButton({ onConfirm }) {
  const [armed, setArmed] = useState(false)
  if (armed) {
    return (
      <span className="flex items-center gap-1">
        <Button variant="danger" className="px-2.5 py-1.5" onClick={onConfirm}>
          Sil
        </Button>
        <Button variant="quiet" className="px-2.5 py-1.5" onClick={() => setArmed(false)}>
          Vazgeç
        </Button>
      </span>
    )
  }
  return (
    <Button variant="quiet" className="px-2.5 py-1.5" onClick={() => setArmed(true)}>
      Sil
    </Button>
  )
}

function ComboForm({ initial, onSave, onCancel, existingKeys }) {
  const [text, setText] = useState(initial ? initial.moves.join('-') : '')
  const [level, setLevel] = useState(initial?.level ?? 'medium')
  const [error, setError] = useState(null)

  const parsed = text.trim() ? parseCombo(text) : null

  const submit = (e) => {
    e.preventDefault()
    const result = parseCombo(text)
    if (result.error) return setError(result.error)
    const key = comboKey(result.moves)
    const unchanged = initial && comboKey(initial.moves) === key
    if (!unchanged && existingKeys.has(key)) return setError('Bu kombinasyon zaten listede.')
    onSave({ id: initial?.id ?? `c:${uid()}`, moves: result.moves, level, builtin: false })
    if (!initial) {
      setText('')
      setError(null)
    }
  }

  return (
    <form onSubmit={submit} className="space-y-3">
      <div>
        <label htmlFor={`combo-${initial?.id ?? 'new'}`} className="sr-only">
          Kombinasyon
        </label>
        <input
          id={`combo-${initial?.id ?? 'new'}`}
          value={text}
          onChange={(e) => {
            setText(e.target.value)
            setError(null)
          }}
          placeholder="Örn. 1-2-slip-2-3"
          autoComplete="off"
          className="w-full rounded-xl border border-line bg-ink px-4 py-3 font-display text-2xl tracking-wider placeholder:font-sans placeholder:text-base placeholder:tracking-normal placeholder:text-dust/60 focus:border-dust focus:outline-none"
        />
        <p className={`mt-1.5 min-h-5 text-xs ${error ? 'text-work' : 'text-dust'}`} role={error ? 'alert' : undefined}>
          {error ?? (parsed?.moves ? comboNames(parsed.moves) : '1–6 yumruklar, slip · roll · pivot · back savunmalar')}
        </p>
      </div>
      <div className="flex flex-wrap items-center gap-3">
        <div className="min-w-56 flex-1">
          <Segmented label="Seviye" options={LEVELS} value={level} onChange={setLevel} />
        </div>
        {onCancel && (
          <Button variant="quiet" onClick={onCancel}>
            Vazgeç
          </Button>
        )}
        <button
          type="submit"
          className="rounded-xl bg-bone px-5 py-2.5 text-sm font-semibold text-ink transition hover:brightness-95"
        >
          {initial ? 'Güncelle' : 'Ekle'}
        </button>
      </div>
    </form>
  )
}

function Legend() {
  return (
    <Card className="grid grid-cols-5 gap-x-3 gap-y-4">
      {Object.entries(MOVES).map(([key, m]) => (
        <div key={key} className="min-w-0">
          {/* toUpperCase() in JS, not CSS: with lang="tr" CSS would turn "slip" into "SLİP" */}
          <div className="font-display text-2xl leading-none tracking-wide text-work">{key.toUpperCase()}</div>
          <div className="mt-1 text-xs leading-snug text-dust">{m.kind === 'punch' ? m.name : m.tr}</div>
        </div>
      ))}
    </Card>
  )
}

function SpeakerIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M11 5 6 9H3v6h3l5 4V5z" />
      <path d="M15.5 8.5a5 5 0 0 1 0 7" />
      <path d="M18.5 5.5a9 9 0 0 1 0 13" />
    </svg>
  )
}
