'use client'

import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { Notice } from '@/components/ui/notice'
import { t } from '@/lib/i18n'
import { getSessionRepository } from '@/lib/session/repository'
import { clearAllData, exportData } from '@/lib/storage/data'
import { browserStorage } from '@/lib/storage/kv'
import { THEME_CHANGE_EVENT, applyTheme } from '@/lib/theme'

const stores = () => ({ local: browserStorage('local'), session: browserStorage('session') })

export function DataSection({ onCleared }: { onCleared: () => void }) {
  const [confirming, setConfirming] = useState(false)
  const [message, setMessage] = useState<{ tone: 'success' | 'neutral'; text: string } | null>(null)

  function download() {
    const now = new Date()
    const data = exportData(stores(), now.toISOString())
    if (data.sessions.length === 0) {
      setMessage({ tone: 'neutral', text: t.settings.exportEmpty })
      return
    }
    const url = URL.createObjectURL(
      new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' }),
    )
    const a = document.createElement('a')
    a.href = url
    a.download = `sua-entrevista-online-${now.toISOString().slice(0, 10)}.json`
    a.click()
    setTimeout(() => URL.revokeObjectURL(url), 0)
  }

  function clear() {
    clearAllData(stores())
    getSessionRepository().invalidate()
    applyTheme('system')
    window.dispatchEvent(new Event(THEME_CHANGE_EVENT))
    setConfirming(false)
    setMessage({ tone: 'success', text: t.settings.cleared })
    onCleared()
  }

  return (
    <div className="flex flex-col gap-6">
      <div>
        <Button variant="secondary" onClick={download}>
          {t.settings.export}
        </Button>
        <p className="mt-2 text-sm text-ink-2">{t.settings.exportHint}</p>
      </div>
      <div>
        {confirming ? (
          <Notice
            tone="danger"
            role="alert"
            title={t.settings.clearConfirm}
            action={
              <div className="flex flex-wrap gap-3">
                <Button onClick={clear} className="bg-danger hover:bg-danger">
                  {t.settings.clearYes}
                </Button>
                <Button variant="secondary" onClick={() => setConfirming(false)}>
                  {t.common.cancel}
                </Button>
              </div>
            }
          />
        ) : (
          <>
            <Button variant="secondary" onClick={() => setConfirming(true)} className="text-danger">
              {t.settings.clear}
            </Button>
            <p className="mt-2 text-sm text-ink-2">{t.settings.clearHint}</p>
          </>
        )}
      </div>
      {message && <Notice tone={message.tone} role="status" title={message.text} />}
    </div>
  )
}
