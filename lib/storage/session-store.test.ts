import { describe, expect, it } from 'vitest'
import { createSession, transition } from '@/lib/session/machine'
import { NOW, later, quizConfig, quizQuestions } from '@/lib/test/fixtures'
import { type KeyValueStorage, memoryStorage } from './kv'
import { migrate } from './migrations'
import {
  MAX_SESSIONS,
  QUARANTINE_KEY_PREFIX,
  SESSION_KEY_PREFIX,
  createSessionStore,
} from './session-store'

function session(id: string, minutes = 0) {
  return transition(createSession(quizConfig, id, NOW), {
    type: 'GENERATION_SUCCEEDED',
    questions: quizQuestions,
    now: later(minutes),
  })
}

describe('SessionStore', () => {
  it('salva e carrega uma sessão (ida e volta)', () => {
    const store = createSessionStore(memoryStorage())
    const s = session('a')
    expect(store.save(s)).toEqual({ ok: true, value: undefined })
    expect(store.load('a')).toEqual({ ok: true, value: s })
  })

  it('retorna null para sessão inexistente', () => {
    expect(createSessionStore(memoryStorage()).load('x')).toEqual({ ok: true, value: null })
  })

  it('lista da mais recente para a mais antiga', () => {
    const store = createSessionStore(memoryStorage())
    store.save(session('old', 1))
    store.save(session('new', 5))
    store.save(session('mid', 3))
    expect(store.list().map((s) => s.id)).toEqual(['new', 'mid', 'old'])
    expect(store.list()[0]).toMatchObject({ role: 'Auxiliar de Contabilidade', mode: 'quiz' })
  })

  it('põe JSON corrompido em quarentena e o tira do histórico', () => {
    const storage = memoryStorage({ [`${SESSION_KEY_PREFIX}bad`]: '{nope' })
    const store = createSessionStore(storage)
    expect(store.load('bad')).toEqual({ ok: false, error: 'corrupted' })
    expect(storage.getItem(`${SESSION_KEY_PREFIX}bad`)).toBeNull()
    expect(storage.getItem(`${QUARANTINE_KEY_PREFIX}bad`)).toBe('{nope')
    expect(store.list()).toEqual([])
  })

  it('põe em quarentena dado que não passa no schema', () => {
    const storage = memoryStorage({
      [`${SESSION_KEY_PREFIX}x`]: JSON.stringify({ schemaVersion: 1, id: 'x' }),
    })
    expect(createSessionStore(storage).load('x')).toEqual({ ok: false, error: 'corrupted' })
  })

  it('não mexe em dado salvo por uma versão futura', () => {
    const raw = JSON.stringify({ ...session('f'), schemaVersion: 99 })
    const storage = memoryStorage({ [`${SESSION_KEY_PREFIX}f`]: raw })
    expect(createSessionStore(storage).load('f')).toEqual({
      ok: false,
      error: 'unsupported_version',
    })
    expect(storage.getItem(`${SESSION_KEY_PREFIX}f`)).toBe(raw)
  })

  it(`mantém no máximo ${MAX_SESSIONS} sessões, removendo as mais antigas`, () => {
    const store = createSessionStore(memoryStorage())
    for (let i = 0; i < MAX_SESSIONS + 3; i++) store.save(session(`s${i}`, i))
    const ids = store.list().map((s) => s.id)
    expect(ids).toHaveLength(MAX_SESSIONS)
    expect(ids).not.toContain('s0')
    expect(ids).toContain(`s${MAX_SESSIONS + 2}`)
  })

  it('com cota cheia, remove a sessão mais antiga e tenta de novo', () => {
    const storage = quotaLimitedStorage(2)
    const store = createSessionStore(storage)
    store.save(session('a', 1))
    store.save(session('b', 2))
    expect(store.save(session('c', 3)).ok).toBe(true)
    expect(store.list().map((s) => s.id)).toEqual(['c', 'b'])
  })

  it('retorna erro de cota quando não há o que remover', () => {
    const store = createSessionStore(quotaLimitedStorage(0))
    expect(store.save(session('a'))).toEqual({ ok: false, error: 'quota' })
  })

  it('clearAll remove só as chaves do app', () => {
    const storage = memoryStorage({ 'outro-app': '1' })
    const store = createSessionStore(storage)
    store.save(session('a'))
    storage.setItem('seo:theme', 'dark')
    store.clearAll()
    expect(storage.length).toBe(1)
    expect(storage.getItem('outro-app')).toBe('1')
  })

  it('sem storage disponível, falha sem lançar exceção', () => {
    const store = createSessionStore(null)
    expect(store.save(session('a'))).toEqual({ ok: false, error: 'unavailable' })
    expect(store.list()).toEqual([])
  })
})

describe('migrate', () => {
  it('aplica migrações em sequência até a versão alvo', () => {
    const migrations = {
      1: (d: Record<string, unknown>) => ({ ...d, a: true }),
      2: (d: Record<string, unknown>) => ({ ...d, b: true }),
    }
    expect(migrate({ schemaVersion: 1 }, migrations, 3)).toEqual({
      ok: true,
      data: { schemaVersion: 3, a: true, b: true },
    })
  })

  it('detecta migração faltando e dado malformado', () => {
    expect(migrate({ schemaVersion: 1 }, {}, 2)).toEqual({ ok: false, reason: 'missing_migration' })
    expect(migrate('x')).toEqual({ ok: false, reason: 'malformed' })
    expect(migrate({ schemaVersion: '1' })).toEqual({ ok: false, reason: 'malformed' })
  })
})

/** Storage que aceita no máximo `max` chaves de sessão e depois lança QuotaExceededError. */
function quotaLimitedStorage(max: number): KeyValueStorage {
  const inner = memoryStorage()
  return {
    get length() {
      return inner.length
    },
    key: inner.key,
    getItem: inner.getItem,
    removeItem: inner.removeItem,
    setItem(k, v) {
      const isNew = inner.getItem(k) === null
      let count = 0
      for (let i = 0; i < inner.length; i++)
        if (inner.key(i)?.startsWith(SESSION_KEY_PREFIX)) count++
      if (isNew && k.startsWith(SESSION_KEY_PREFIX) && count >= max) {
        throw new DOMException('cheio', 'QuotaExceededError')
      }
      inner.setItem(k, v)
    },
  }
}
