import { describe, expect, test } from 'bun:test'
import { readFileSync } from 'node:fs'
import { renderToStaticMarkup } from 'react-dom/server'
import { ReportView } from '@/components/ReportView'
import { parsePack } from '@/lib/pack'

const pack = parsePack(
  JSON.parse(
    readFileSync(
      new URL('../../public/sample-slop-report.json', import.meta.url),
      'utf8',
    ),
  ),
)

describe('ReportView', () => {
  const html = renderToStaticMarkup(<ReportView pack={pack} />)

  test('says which way the scale goes', () => {
    expect(html).toContain('0 es hecho por humanos, 100 es todo slop')
  })

  test('shows the score, the verdict and the totals', () => {
    expect(html).toContain(String(pack.score))
    expect(html).toContain(pack.verdict)
    expect(html).toContain(`${pack.counts.tells} tells`)
  })

  test('shows every tell with its severity in words, not only colour', () => {
    for (const tell of pack.tells) {
      expect(html).toContain(tell.rule)
      expect(html).toContain(tell.fix)
    }
    expect(html).toMatch(/Alta|Media|Baja/)
  })

  test('shows the line that fired each tell', () => {
    const first = pack.tells.find((tell) => tell.evidence.length > 0)
    const evidence = first?.evidence[0]
    expect(evidence).toBeDefined()
    if (evidence) {
      expect(html).toContain(`${evidence.file}:${evidence.line}`)
      expect(html).toContain(evidence.excerpt.slice(0, 24))
    }
  })

  test('carries the agent task', () => {
    expect(html).toContain(pack.task.goal)
    expect(html).toContain('Listo cuando:')
    expect(html).toContain('--max-slop 15')
    expect(html).not.toContain('--max-score')
    expect(html).toContain('Copiar JSON')
  })
})

describe('ReportView with a big report', () => {
  const tells = Array.from({ length: 120 }, (_, index) => ({
    ...pack.tells[0],
    rule: `color/tell-${index}`,
  }))
  const tasks = Array.from({ length: 900 }, (_, index) => ({
    ...pack.task.tasks[0],
    id: index + 1,
  }))
  const big = {
    ...pack,
    tells,
    task: { ...pack.task, tasks },
  }
  const html = renderToStaticMarkup(<ReportView pack={big} />)

  test('renders a page of each list, not all of it', () => {
    expect(html).toContain('color/tell-0')
    expect(html).not.toContain('color/tell-119')
    expect((html.match(/<li /g) ?? []).length).toBeLessThan(120)
  })

  test('says how many are left and offers more', () => {
    expect(html).toContain('Mostrar')
    expect(html).toContain('Faltan 110')
    expect(html).toContain('Faltan 880')
  })
})
