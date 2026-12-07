import { describe, expect, test } from 'bun:test'
import { readFileSync } from 'node:fs'
import { renderToStaticMarkup } from 'react-dom/server'
import { ReportView } from '@/components/ReportView'
import { TellDetails } from '@/components/TellDetails'
import { TellTable } from '@/components/TellTable'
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

describe('ReportView with an image report', () => {
  const images = parsePack(
    JSON.parse(
      readFileSync(
        new URL('../lib/fixtures/image-pack.json', import.meta.url),
        'utf8',
      ),
    ),
  )
  const html = renderToStaticMarkup(<ReportView pack={images} />)

  test('says designs instead of files and has the Imágenes tile', () => {
    expect(html).toContain(`${images.scanned} diseños`)
    expect(html).not.toContain(`${images.scanned} archivos`)
    expect(html).toContain('Imágenes')
  })

  test('lists the designs worst first', () => {
    const order = [
      'ig-post-01.png',
      'og-card.jpg',
      'linkedin-banner.png',
      'story-03.webp',
    ].map((file) => html.indexOf(`>${file}<`))
    expect(order.every((index) => index > -1)).toBe(true)
    expect([...order].sort((a, b) => a - b)).toEqual(order)
  })

  test('draws the region of a finding as an outlined box, in percent', () => {
    // ig-post-01.png, centered-everything: x 20 %, y 30 %, 60 % by 40 %
    expect(html).toContain('left:20%;top:30%;width:60%;height:40%')
    expect(html).toContain('border-2')
  })

  test('a whole-canvas region draws no box', () => {
    expect(html).not.toContain('left:0%;top:0%;width:100%;height:100%')
  })

  test('no design is selected at first, so nothing is filtered', () => {
    expect(html).not.toContain('Viendo sólo')
  })

  test('a design without a thumbnail gets a dotted box with its name', () => {
    expect(html).toContain('border-dotted')
    expect(html).toContain('og-card.jpg')
  })

  test('a selected design narrows the tells and the evidence to it', () => {
    const only = renderToStaticMarkup(
      <TellTable pack={images} image="linkedin-banner.png" />,
    )
    expect(only).toContain('imagery/stock-photo')
    expect(only).toContain('composition/centered-everything')
    expect(only).not.toContain('ornament/glow-blob')

    const details = renderToStaticMarkup(
      <TellDetails pack={images} image="og-card.jpg" />,
    )
    // og-card.jpg's three-up finding: the box is drawn, the other design's evidence is not
    expect(details).toContain('left:5%;top:55%;width:90%;height:30%')
    expect(details).not.toContain('left:20%;top:30%')
  })

  test('the code report has no Imágenes tile', () => {
    const code = renderToStaticMarkup(<ReportView pack={pack} />)
    expect(code).not.toContain('Imágenes')
  })
})
