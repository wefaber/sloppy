import { describe, expect, test } from 'bun:test'
import { categoriesOf, parsePack, pct } from './pack.ts'

const pack = {
  generatedAt: '2026-12-05T22:40:00.000Z',
  tool: '@wefaber/slop@0.2.0',
  root: 'E:/Proyectos/faku-org/hello-faku',
  score: 72,
  verdict: 'Light slop',
  scanned: 21,
  verified: true,
  dismissed: 1,
  counts: { tells: 2, findings: 3 },
  categories: [],
  tells: [
    {
      rule: 'components/frosted-glass',
      category: 'components',
      severity: 'high',
      message: 'Frosted glass.',
      fix: 'Opaque surface.',
      count: 2,
      share: 0.66,
      files: ['src/App.css'],
      evidence: [
        {
          file: 'src/App.css',
          line: 365,
          excerpt: 'backdrop-filter: blur(20px);',
        },
      ],
    },
    {
      rule: 'color/glow',
      category: 'color',
      severity: 'medium',
      message: 'Glow.',
      fix: 'One float shadow.',
      count: 1,
      share: 0.34,
      files: ['src/App.css'],
      evidence: [],
    },
  ],
  task: {
    goal: 'g',
    rules: ['a'],
    done: 'd',
    tasks: [
      {
        id: 1,
        rule: 'color/glow',
        severity: 'medium',
        file: 'src/App.css',
        line: 9,
        excerpt: 'x',
        fix: 'y',
      },
    ],
  },
}

describe('parsePack', () => {
  test('reads a pack and keeps its evidence', () => {
    const parsed = parsePack(pack)
    expect(parsed.score).toBe(72)
    expect(parsed.tells[0]?.evidence[0]?.line).toBe(365)
    expect(parsed.task.tasks.length).toBe(1)
  })

  test('derives the categories when the pack has none', () => {
    const categories = categoriesOf(parsePack(pack))
    expect(categories[0]?.category).toBe('components')
    expect(categories[0]?.share).toBeCloseTo(2 / 3, 5)
  })

  test('says what is missing instead of rendering half a page', () => {
    expect(() => parsePack({ score: 1 })).toThrow(
      'faltan verdict, tells, counts, task',
    )
    expect(() => parsePack('nope')).toThrow('no es un objeto JSON')
    expect(() => parsePack({ ...pack, task: {} })).toThrow('task.tasks')
  })
})

test('pct rounds and clamps', () => {
  expect(pct(0.664)).toBe('66%')
  expect(pct(2)).toBe('100%')
})
