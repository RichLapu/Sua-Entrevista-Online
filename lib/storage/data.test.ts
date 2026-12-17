import { describe, expect, it } from 'vitest'
import { createSession } from '@/lib/session/machine'
import { NOW, quizConfig } from '@/lib/test/fixtures'
import { BYOK_KEY } from './byok'
import { clearAllData, exportData } from './data'
import { memoryStorage } from './kv'
import { createSessionStore } from './session-store'

describe('exportar e apagar dados', () => {
  it('exporta as sessões válidas e nunca a chave BYOK', () => {
    const local = memoryStorage({ [BYOK_KEY]: 'AIzaSyTESTKEY1234567890', 'outro-site': 'x' })
    createSessionStore(local).save(createSession(quizConfig, 's1', NOW))
    const data = exportData({ local, session: null }, NOW)
    expect(data.sessions.map((s) => s.id)).toEqual(['s1'])
    expect(JSON.stringify(data)).not.toContain('AIzaSyTESTKEY')
  })

  it('apaga só as chaves do app, nos dois storages', () => {
    const local = memoryStorage({ 'seo:session:s1': '{}', 'seo:theme': 'dark', 'outro-site': 'x' })
    const session = memoryStorage({ [BYOK_KEY]: 'AIzaSyTESTKEY1234567890' })
    expect(clearAllData({ local, session })).toBe(3)
    expect(local.length).toBe(1)
    expect(local.getItem('outro-site')).toBe('x')
    expect(session.length).toBe(0)
  })
})
