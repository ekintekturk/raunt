import { useCallback, useEffect, useState } from 'react'
import { useLocalStorage } from './hooks/useLocalStorage'
import { DEFAULT_SETTINGS } from './lib/settings'
import { setVolume } from './lib/audio'
import { streaks } from './lib/stats'
import Workout from './pages/Workout'
import Combos from './pages/Combos'
import History from './pages/History'
import Settings from './pages/Settings'

const TABS = [
  { id: 'train', label: 'Antrenman' },
  { id: 'combos', label: 'Kombolar' },
  { id: 'history', label: 'Günlük' },
  { id: 'settings', label: 'Ayarlar' },
]

const KEYS = {
  settings: 'raunt.settings.v1',
  sessions: 'raunt.sessions.v1',
  customCombos: 'raunt.customCombos.v1',
  disabledIds: 'raunt.disabledCombos.v1',
}

export default function App() {
  const [tab, setTab] = useState('train')
  const [workoutActive, setWorkoutActive] = useState(false)

  const [settings, setSettings] = useLocalStorage(KEYS.settings, DEFAULT_SETTINGS, { merge: true })
  const [sessions, setSessions] = useLocalStorage(KEYS.sessions, [])
  const [customCombos, setCustomCombos] = useLocalStorage(KEYS.customCombos, [])
  const [disabledIds, setDisabledIds] = useLocalStorage(KEYS.disabledIds, [])

  useEffect(() => setVolume(settings.volume), [settings.volume])

  const onActiveChange = useCallback((active) => setWorkoutActive(active), [])
  const addSession = (session) => setSessions((list) => [...list, session])

  const exportData = () => ({ app: 'raunt', version: 1, exportedAt: new Date().toISOString(), settings, sessions, customCombos, disabledIds })

  const importData = (data) => {
    if (data?.app !== 'raunt' || !Array.isArray(data.sessions)) throw new Error('Bu bir Raunt yedeği değil.')
    setSettings({ ...DEFAULT_SETTINGS, ...data.settings })
    setSessions(data.sessions)
    setCustomCombos(Array.isArray(data.customCombos) ? data.customCombos : [])
    setDisabledIds(Array.isArray(data.disabledIds) ? data.disabledIds : [])
  }

  const clearAll = () => {
    setSettings(DEFAULT_SETTINGS)
    setSessions([])
    setCustomCombos([])
    setDisabledIds([])
  }

  return (
    <div className="min-h-screen">
      {!workoutActive && (
        <header className="sticky top-0 z-40 border-b border-line/60 bg-ink/85 backdrop-blur">
          <div className="mx-auto flex max-w-3xl items-center justify-between gap-4 px-4 py-3">
            <button type="button" onClick={() => setTab('train')} className="flex items-center gap-2" aria-label="Raunt ana sayfa">
              <span className="grid h-8 w-8 place-items-center rounded-full border-[3px] border-work">
                <span className="h-2 w-2 rounded-full bg-bone" />
              </span>
              <span className="font-display text-3xl leading-none tracking-[0.12em]">Raunt</span>
            </button>
            <nav className="hidden gap-1 sm:flex" aria-label="Bölümler">
              {TABS.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setTab(t.id)}
                  aria-current={tab === t.id ? 'page' : undefined}
                  className={`rounded-lg px-3 py-2 text-sm whitespace-nowrap transition ${
                    tab === t.id ? 'bg-panel font-semibold text-bone' : 'text-dust hover:text-bone'
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </nav>
          </div>
        </header>
      )}

      {!workoutActive && (
        <nav
          className="fixed inset-x-0 bottom-0 z-40 grid grid-cols-4 border-t border-line bg-ink/95 pb-[env(safe-area-inset-bottom)] backdrop-blur sm:hidden"
          aria-label="Bölümler (mobil)"
        >
          {TABS.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              aria-current={tab === t.id ? 'page' : undefined}
              className={`py-3.5 text-xs transition ${tab === t.id ? 'font-semibold text-bone' : 'text-dust'}`}
            >
              <span className={`mx-auto mb-1 block h-1 w-6 rounded-full ${tab === t.id ? 'bg-work' : 'bg-transparent'}`} />
              {t.label}
            </button>
          ))}
        </nav>
      )}

      <main className={workoutActive ? '' : 'pb-20 sm:pb-0'}>
        {tab === 'train' && (
          <Workout
            settings={settings}
            setSettings={setSettings}
            customCombos={customCombos}
            disabledIds={disabledIds}
            onSave={addSession}
            streak={streaks(sessions).current}
            onActiveChange={onActiveChange}
          />
        )}
        {tab === 'combos' && (
          <Combos
            customCombos={customCombos}
            setCustomCombos={setCustomCombos}
            disabledIds={disabledIds}
            setDisabledIds={setDisabledIds}
            callStyle={settings.callStyle}
          />
        )}
        {tab === 'history' && <History sessions={sessions} setSessions={setSessions} onGoTrain={() => setTab('train')} />}
        {tab === 'settings' && (
          <Settings settings={settings} setSettings={setSettings} exportData={exportData} importData={importData} clearAll={clearAll} />
        )}
      </main>
    </div>
  )
}
