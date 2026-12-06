import { useRef, useState } from 'react'
import { LEVELS } from '../lib/combos'
import { CALL_PACES, DEFAULT_SETTINGS } from '../lib/settings'
import { bell, setVolume, speak, speechSupported, unlockAudio } from '../lib/audio'
import { mmss } from '../lib/format'
import { Button, Card, Segmented, SectionTitle, Stepper } from '../components/ui'

const WARN_OPTIONS = [
  { id: 0, label: 'Yok' },
  { id: 10, label: '10 sn' },
  { id: 15, label: '15 sn' },
  { id: 30, label: '30 sn' },
]

export default function Settings({ settings, setSettings, exportData, importData, clearAll }) {
  const set = (key) => (value) => setSettings((s) => ({ ...s, [key]: value }))

  const testSound = () => {
    unlockAudio()
    setVolume(settings.volume)
    bell(1)
    if (settings.voice) setTimeout(() => speak(settings.callStyle === 'numbers' ? 'one, two, three' : 'jab, cross, hook', { rate: settings.speechRate }), 700)
  }

  return (
    <div className="mx-auto max-w-3xl space-y-6 px-4 pt-6 pb-12">
      <Card>
        <SectionTitle>Zamanlama</SectionTitle>
        <div className="divide-y divide-line">
          <Row label="Round sayısı">
            <Stepper label="Round sayısı" value={settings.rounds} onChange={set('rounds')} min={1} max={15} />
          </Row>
          <Row label="Round süresi">
            <Stepper label="Round süresi" value={settings.roundSec} onChange={set('roundSec')} min={30} max={300} step={15} format={mmss} />
          </Row>
          <Row label="Dinlenme">
            <Stepper label="Dinlenme" value={settings.restSec} onChange={set('restSec')} min={10} max={180} step={5} format={mmss} />
          </Row>
          <Row label="Hazırlık" hint="İlk zilden önce">
            <Stepper label="Hazırlık" value={settings.prepSec} onChange={set('prepSec')} min={0} max={30} step={5} format={mmss} />
          </Row>
          <Row label="Son saniye uyarısı" hint="Tahta tıkırtısı">
            <Segmented label="Son saniye uyarısı" options={WARN_OPTIONS} value={settings.warnSec} onChange={set('warnSec')} />
          </Row>
        </div>
      </Card>

      <Card>
        <SectionTitle>Kombinasyon okuma</SectionTitle>
        <div className="space-y-5">
          <Field label="Seviye" hint="Seçilen seviye ve altındakiler karışık gelir, seçilen seviye daha sık.">
            <Segmented label="Seviye" options={LEVELS} value={settings.level} onChange={set('level')} />
          </Field>
          <Field label="Sıklık">
            <Segmented label="Sıklık" options={CALL_PACES} value={settings.callPace} onChange={set('callPace')} />
          </Field>
          <Field label="Okuma şekli">
            <Segmented
              label="Okuma şekli"
              options={[
                { id: 'names', label: 'İsimle (jab, cross)' },
                { id: 'numbers', label: 'Numarayla (one, two)' },
              ]}
              value={settings.callStyle}
              onChange={set('callStyle')}
            />
          </Field>
        </div>
      </Card>

      <Card>
        <SectionTitle>Ses</SectionTitle>
        <div className="space-y-5">
          <label className="flex cursor-pointer items-center justify-between gap-4">
            <span>
              <span className="block text-sm font-medium">Sesli okuma</span>
              <span className="block text-xs text-dust">
                {speechSupported() ? 'Tarayıcının konuşma sentezini kullanır.' : 'Bu tarayıcı sesli okumayı desteklemiyor.'}
              </span>
            </span>
            <input
              type="checkbox"
              className="h-5 w-5 accent-[var(--color-work)]"
              checked={settings.voice}
              onChange={(e) => set('voice')(e.target.checked)}
            />
          </label>
          <Field label={`Ses seviyesi · %${Math.round(settings.volume * 100)}`}>
            <input
              type="range"
              min="0"
              max="1"
              step="0.05"
              value={settings.volume}
              onChange={(e) => set('volume')(Number(e.target.value))}
              className="w-full"
              aria-label="Ses seviyesi"
            />
          </Field>
          <Field label={`Konuşma hızı · ${settings.speechRate.toFixed(1)}×`}>
            <input
              type="range"
              min="0.8"
              max="1.6"
              step="0.1"
              value={settings.speechRate}
              onChange={(e) => set('speechRate')(Number(e.target.value))}
              className="w-full"
              aria-label="Konuşma hızı"
            />
          </Field>
          <Button onClick={testSound}>Sesi dene</Button>
        </div>
      </Card>

      <Card>
        <SectionTitle>Veri</SectionTitle>
        <p className="mb-4 text-sm text-dust">
          Her şey bu tarayıcının LocalStorage’ında duruyor; sunucuya hiçbir şey gitmiyor. Başka cihaza taşımak için yedek al.
        </p>
        <DataActions exportData={exportData} importData={importData} clearAll={clearAll} onResetSettings={() => setSettings(DEFAULT_SETTINGS)} />
      </Card>
    </div>
  )
}

function Row({ label, hint, children }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 py-3 first:pt-0 last:pb-0">
      <div>
        <div className="text-sm font-medium">{label}</div>
        {hint && <div className="text-xs text-dust">{hint}</div>}
      </div>
      {children}
    </div>
  )
}

function Field({ label, hint, children }) {
  return (
    <div>
      <div className="mb-2 text-sm font-medium">{label}</div>
      {children}
      {hint && <p className="mt-1.5 text-xs text-dust">{hint}</p>}
    </div>
  )
}

function DataActions({ exportData, importData, clearAll, onResetSettings }) {
  const fileRef = useRef(null)
  const [message, setMessage] = useState(null)
  const [confirmClear, setConfirmClear] = useState(false)

  const download = () => {
    const blob = new Blob([JSON.stringify(exportData(), null, 2)], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `raunt-yedek-${new Date().toISOString().slice(0, 10)}.json`
    a.click()
    URL.revokeObjectURL(url)
  }

  const upload = async (e) => {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return
    try {
      const data = JSON.parse(await file.text())
      importData(data)
      setMessage({ ok: true, text: 'Yedek yüklendi.' })
    } catch (err) {
      setMessage({ ok: false, text: err.message || 'Dosya okunamadı.' })
    }
  }

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap gap-2">
        <Button onClick={download}>Yedeği indir (.json)</Button>
        <Button onClick={() => fileRef.current?.click()}>Yedekten yükle</Button>
        <input ref={fileRef} type="file" accept="application/json,.json" className="hidden" onChange={upload} />
        <Button variant="quiet" onClick={onResetSettings}>
          Ayarları sıfırla
        </Button>
        {confirmClear ? (
          <>
            <Button
              variant="danger"
              onClick={() => {
                clearAll()
                setConfirmClear(false)
                setMessage({ ok: true, text: 'Tüm veriler silindi.' })
              }}
            >
              Evet, her şeyi sil
            </Button>
            <Button variant="quiet" onClick={() => setConfirmClear(false)}>
              Vazgeç
            </Button>
          </>
        ) : (
          <Button variant="danger" onClick={() => setConfirmClear(true)}>
            Tüm verileri sil
          </Button>
        )}
      </div>
      {message && <p className={`text-sm ${message.ok ? 'text-rest' : 'text-work'}`}>{message.text}</p>}
    </div>
  )
}
