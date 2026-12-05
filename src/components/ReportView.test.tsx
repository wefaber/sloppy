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
    expect(html).toMatch(/alta|media|baja/)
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
    expect(html).toContain('--max-score 85')
    expect(html).toContain('Copiar JSON')
  })
})
