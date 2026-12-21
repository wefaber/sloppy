import { describe, expect, test } from 'bun:test'
import { readFileSync } from 'node:fs'
import {
  HISTORY_KEY,
  MAX_ENTRIES,
  MAX_PER_SOURCE,
  loadHistory,
  makeEntry,
  record,
  removeSource,
  saveHistory,
} from './history.ts'
import {
  ageLabel,
  deltaLabel,
  forSource,
  scoreDelta,
  sourcesOf,
} from './history-view.ts'
import { parsePack } from './pack.ts'

const base = parsePack(
  JSON.parse(
    readFileSync(
      new URL('../../public/sample-slop-report.json', import.meta.url),
      'utf8',
    ),
  ),
)
const at = (minute: number) => new Date(Date.UTC(2026, 11, 6, 12, minute))
const entry = (source: string, score: number, minute: number) =>
  makeEntry(source, 'url', { ...base, score }, at(minute))

describe('record', () => {
  test('adds on top and keeps the older snapshots of the same source', () => {
    const first = entry('https://a.uy/', 60, 0)
    const second = entry('https://a.uy/', 75, 5)
    const history = record(record([], first), second)
    expect(history.map((item) => item.id)).toEqual([second.id, first.id])
  })

  test('caps the snapshots per source, dropping the oldest', () => {
    let history = [] as ReturnType<typeof record>
    for (let index = 0; index < MAX_PER_SOURCE + 3; index++)
      history = record(history, entry('https://a.uy/', index, index))
    expect(forSource(history, 'https://a.uy/')).toHaveLength(MAX_PER_SOURCE)
    expect(history[0].pack.score).toBe(MAX_PER_SOURCE + 2)
  })

  test('caps the whole history', () => {
    let history = [] as ReturnType<typeof record>
    for (let index = 0; index < MAX_ENTRIES + 5; index++)
      history = record(history, entry(`https://site-${index}.uy/`, 50, index))
    expect(history).toHaveLength(MAX_ENTRIES)
  })
})

describe('sourcesOf and scoreDelta', () => {
  const a1 = entry('https://a.uy/', 60, 0)
  const b1 = entry('https://b.uy/', 90, 1)
  const a2 = entry('https://a.uy/', 75, 2)
  const history = [a2, b1, a1]

  test('one row per source, latest first, with its count', () => {
    const rows = sourcesOf(history)
    expect(rows.map((row) => row.source)).toEqual([
      'https://a.uy/',
      'https://b.uy/',
    ])
    expect(rows[0].count).toBe(2)
    expect(rows[0].latest.id).toBe(a2.id)
  })

  test('the delta is against the previous snapshot of the same source', () => {
    expect(scoreDelta(history, a2)).toBe(15)
    expect(scoreDelta(history, a1)).toBeNull()
    expect(scoreDelta(history, b1)).toBeNull()
  })

  test('removing a source leaves the others', () => {
    expect(removeSource(history, 'https://a.uy/')).toEqual([b1])
  })
})

describe('storage', () => {
  test('round-trips, and a corrupt value reads as empty', () => {
    const store = new Map<string, string>()
    const storage = {
      getItem: (key: string) => store.get(key) ?? null,
      setItem: (key: string, value: string) => void store.set(key, value),
    }
    const saved = [entry('https://a.uy/', 70, 0)]
    saveHistory(saved, storage)
    expect(loadHistory(storage)).toEqual(saved)
    store.set(HISTORY_KEY, '{nope')
    expect(loadHistory(storage)).toEqual([])
    store.set(HISTORY_KEY, JSON.stringify([{ foo: 1 }, saved[0]]))
    expect(loadHistory(storage)).toEqual(saved)
  })

  test('a full store drops the oldest snapshot and keeps the newest', () => {
    const history = [
      entry('https://a.uy/', 1, 3),
      entry('https://a.uy/', 2, 2),
      entry('https://a.uy/', 3, 1),
    ]
    const storage = {
      setItem: (_key: string, value: string) => {
        if ((JSON.parse(value) as unknown[]).length > 1) throw new Error('full')
      },
    }
    const kept = saveHistory(history, storage)
    expect(kept).toEqual([history[0]])
  })
})

describe('labels', () => {
  const now = at(0).getTime()
  test('age in minutes, hours and days', () => {
    expect(ageLabel(at(0).toISOString(), now)).toBe('hace un momento')
    expect(ageLabel(new Date(now - 5 * 60_000).toISOString(), now)).toBe(
      'hace 5 min',
    )
    expect(ageLabel(new Date(now - 3 * 3_600_000).toISOString(), now)).toBe(
      'hace 3 h',
    )
    expect(ageLabel(new Date(now - 2 * 86_400_000).toISOString(), now)).toBe(
      'hace 2 d',
    )
  })

  test('delta in words, not only a sign', () => {
    expect(deltaLabel(null)).toBe('Primer chequeo')
    expect(deltaLabel(0)).toContain('Sin cambios')
    expect(deltaLabel(-6)).toBe('Mejoró 6 desde el anterior')
    expect(deltaLabel(4)).toBe('Empeoró 4 desde el anterior')
  })
})
