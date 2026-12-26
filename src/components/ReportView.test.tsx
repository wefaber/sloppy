import { describe, expect, test } from 'bun:test'
import { readFileSync } from 'node:fs'
import { renderToStaticMarkup } from 'react-dom/server'
import { ReportView } from '@/components/ReportView'
import { TellDock } from '@/components/TellDock'
import { TellTable } from '@/components/TellTable'
import { parsePack } from '@/lib/pack'
import { tellsOn } from '@/lib/report'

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
    expect(html).toContain('Exportar')
  })

  test('splits the report into sections, one rendered at a time', () => {
    expect(html).toContain('Secciones del reporte')
    expect(html).toContain('Resumen')
    expect(html).toContain('Tells')
    expect(html).toContain('Tarea para un agente')
    expect(html).not.toContain('Copiar JSON')
  })

  test('the category chart carries the share of every group', () => {
    for (const category of pack.categories) {
      expect(html).toContain(
        `${category.findings} · ${Math.round(category.share * 100)}%`,
      )
    }
  })
})

describe('Tells section', () => {
  const html = renderToStaticMarkup(
    <ReportView pack={pack} initialSection="tells" />,
  )

  test('shows every tell with its severity in words, not only colour', () => {
    for (const tell of pack.tells) {
      expect(html).toContain(tell.rule)
      expect(html).toContain(tell.fix)
    }
    expect(html).toMatch(/Alta|Media|Baja/)
  })

  test('filters sit above the table and every row opens its evidence', () => {
    expect(html).toContain('Filtrar por severidad')
    expect(html).toContain('Buscar en regla, fix o archivo')
    expect(html).toContain(`Ver evidencia de ${pack.tells[0]!.rule}`)
  })
})

describe('TellDock', () => {
  const first = pack.tells.find((tell) => tell.evidence.length > 0)!
  const evidence = first.evidence[0]!
  const html = renderToStaticMarkup(
    <TellDock pack={pack} tell={first} onClose={() => {}} />,
  )

  test('shows the line that fired the tell with its file and fix', () => {
    expect(html).toContain(`${evidence.file}:${evidence.line}`)
    expect(html).toContain(evidence.excerpt.slice(0, 24))
    expect(html).toContain(first.rule)
    expect(html).toContain(first.fix)
  })
})

describe('Tarea section', () => {
  const html = renderToStaticMarkup(
    <ReportView pack={pack} initialSection="tarea" />,
  )

  test('carries the agent task', () => {
    expect(html).toContain(pack.task.goal)
    expect(html).toContain('Listo cuando:')
    expect(html).toContain('--max-slop 15')
    expect(html).not.toContain('--max-score')
    expect(html).toContain('Copiar JSON')
  })
})

describe('big reports', () => {
  const tells = Array.from({ length: 120 }, (_, index) => ({
    ...pack.tells[0]!,
    rule: `color/tell-${index}`,
  }))
  const tasks = Array.from({ length: 900 }, (_, index) => ({
    ...pack.task.tasks[0]!,
    id: index + 1,
  }))
  const big = {
    ...pack,
    tells,
    task: { ...pack.task, tasks },
  }

  test('renders a page of tells, not all of them', () => {
    const html = renderToStaticMarkup(
      <ReportView pack={big} initialSection="tells" />,
    )
    expect(html).toContain('color/tell-0')
    expect(html).not.toContain('color/tell-119')
    expect(html).toContain('Faltan 110')
    expect((html.match(/<tr>/g) ?? []).length).toBeLessThan(40)
  })

  test('renders a page of tasks and says how many are left', () => {
    const html = renderToStaticMarkup(
      <ReportView pack={big} initialSection="tarea" />,
    )
    expect(html).toContain('Faltan 880')
  })
})

describe('image reports', () => {
  const images = parsePack(
    JSON.parse(
      readFileSync(
        new URL('../lib/fixtures/image-pack.json', import.meta.url),
        'utf8',
      ),
    ),
  )
  const summary = renderToStaticMarkup(<ReportView pack={images} />)
  const gallery = renderToStaticMarkup(
    <ReportView pack={images} initialSection="imagenes" />,
  )

  test('says designs instead of files and has the Imágenes section', () => {
    expect(summary).toContain(`${images.scanned} diseños`)
    expect(summary).not.toContain(`${images.scanned} archivos`)
    expect(gallery).toContain('Imágenes')
  })

  test('lists the designs worst first', () => {
    const order = [
      'ig-post-01.png',
      'og-card.jpg',
      'linkedin-banner.png',
      'story-03.webp',
    ].map((file) => gallery.indexOf(`>${file}<`))
    expect(order.every((index) => index > -1)).toBe(true)
    expect([...order].sort((a, b) => a - b)).toEqual(order)
  })

  test('no design is selected at first, so nothing is filtered', () => {
    expect(gallery).not.toContain('Viendo sólo')
    expect(summary).not.toContain('Viendo sólo')
  })

  test('a design without a thumbnail gets a dotted box with its name', () => {
    expect(gallery).toContain('border-dotted')
    expect(gallery).toContain('og-card.jpg')
  })

  test('draws the region of a finding as an outlined box, in percent', () => {
    // ig-post-01.png, centered-everything: x 20 %, y 30 %, 60 % by 40 %
    const tell = images.tells.find((entry) =>
      entry.evidence.some(
        (item) => item.file === 'ig-post-01.png' && item.region?.x === 0.2,
      ),
    )!
    const html = renderToStaticMarkup(
      <TellDock pack={images} tell={tell} onClose={() => {}} />,
    )
    expect(html).toContain('left:20%;top:30%;width:60%;height:40%')
    expect(html).toContain('border-2')
  })

  test('a whole-canvas region draws no box', () => {
    const tell = images.tells.find((entry) =>
      entry.evidence.some(
        (item) => item.file === 'ig-post-01.png' && item.region?.x === 0,
      ),
    )!
    const html = renderToStaticMarkup(
      <TellDock pack={images} tell={tell} onClose={() => {}} />,
    )
    expect(html).not.toContain('left:0%;top:0%;width:100%;height:100%')
  })

  test('a selected design narrows the tells and the evidence to it', () => {
    const only = renderToStaticMarkup(
      <TellTable pack={images} image="linkedin-banner.png" />,
    )
    expect(only).toContain('imagery/stock-photo')
    expect(only).toContain('composition/centered-everything')
    expect(only).not.toContain('ornament/glow-blob')

    const tell = tellsOn(images, 'og-card.jpg')[0]!
    const dock = renderToStaticMarkup(
      <TellDock
        pack={images}
        tell={tell}
        image="og-card.jpg"
        onClose={() => {}}
      />,
    )
    // og-card.jpg's three-up finding: the box is drawn, the other design's evidence is not
    expect(dock).toContain('left:5%;top:55%;width:90%;height:30%')
    expect(dock).not.toContain('left:20%;top:30%')
  })

  test('the code report has no Imágenes section', () => {
    const code = renderToStaticMarkup(<ReportView pack={pack} />)
    expect(code).not.toContain('Imágenes')
  })
})

describe('text reports', () => {
  const text = parsePack(
    JSON.parse(
      readFileSync(
        new URL('../lib/fixtures/text-pack.json', import.meta.url),
        'utf8',
      ),
    ),
  )
  const at = (section: 'resumen' | 'texto' | 'tells' | 'tarea') =>
    renderToStaticMarkup(<ReportView pack={text} initialSection={section} />)

  test('says what the score measures and never that a person or a model wrote it', () => {
    const summary = at('resumen')
    expect(summary).toContain('0 es escritura concreta')
    expect(summary).toContain('No prueba quién lo escribió')
    expect(summary).not.toContain('hecho por humanos')
    expect(summary).toContain('Frases hechas')
  })

  test('shows the corrected text and how many findings it covers', () => {
    const fixed = at('texto')
    expect(fixed).toContain('3 de 8 hallazgos ya corregidos')
    expect(fixed).toContain('Buscar trabajo es más que')
    expect(fixed).not.toContain('En conclusión')
  })

  test('the weight goes in the table, the task and the evidence', () => {
    expect(at('tells')).toContain('Peso en el score')
    expect(at('tells')).toContain('17,2%')
    const task = at('tarea')
    expect(task).toContain('10,4% del score')
    expect(task).toMatch(/<del[^>]*>Es importante destacar que un<\/del>/)
    const tell = text.tells.find((entry) => entry.rule === 'phrasing/signpost')!
    const dock = renderToStaticMarkup(
      <TellDock pack={text} tell={tell} onClose={() => {}} />,
    )
    expect(dock).toContain('whitespace-pre-wrap')
    expect(dock).toMatch(/<ins[^>]*>Un<\/ins>/)
  })

  test('a report without weights keeps the old column, and no corrected text', () => {
    const code = renderToStaticMarkup(
      <ReportView pack={pack} initialSection="tells" />,
    )
    expect(code).not.toContain('Peso en el score')
    expect(code).not.toContain('Texto corregido')
  })
})
