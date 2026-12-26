import { describe, expect, test } from 'bun:test'
import { readFileSync } from 'node:fs'
import { briefMarkdown, jsonFile, slugOf, tasksCsv } from './export.ts'
import { parsePack } from './pack.ts'

const pack = parsePack(
  JSON.parse(
    readFileSync(
      new URL('../../public/sample-slop-report.json', import.meta.url),
      'utf8',
    ),
  ),
)

describe('slugOf', () => {
  test('keeps the last segment of a path or a host', () => {
    expect(slugOf('E:/Proyectos/faku-org/hello-faku')).toBe('hello-faku')
    expect(slugOf('E:\\Proyectos\\WeFaber\\wepanel\\')).toBe('wepanel')
    expect(slugOf('https://jobit.uy/')).toBe('jobit.uy')
  })
  test('never returns an empty name', () => {
    expect(slugOf('')).toBe('report')
  })
})

describe('exports', () => {
  test('the JSON file parses back to the same pack', () => {
    const file = jsonFile(pack)
    expect(file.name).toMatch(/\.json$/)
    expect(parsePack(JSON.parse(file.text))).toEqual(pack)
  })

  test('the brief carries the score, every tell and its fix', () => {
    const brief = briefMarkdown(pack)
    expect(brief).toContain(`${pack.score}/100`)
    for (const tell of pack.tells) {
      expect(brief).toContain(tell.rule)
      expect(brief).toContain(tell.fix)
    }
  })

  test('the CSV has one row per task and quotes what needs it', () => {
    const lines = tasksCsv(pack).trimEnd().split('\n')
    expect(lines[0]).toBe(
      'id,rule,severity,file,line,excerpt,fix,weight,correction',
    )
    expect(lines.length).toBeGreaterThanOrEqual(1 + 1)
    const tricky = tasksCsv({
      ...pack,
      task: {
        ...pack.task,
        tasks: [
          {
            id: 1,
            rule: 'a/b',
            severity: 'low',
            file: 'x.css',
            line: 3,
            excerpt: 'say "hi", ok',
            fix: 'f',
          },
        ],
      },
    })
    expect(tricky).toContain('"say ""hi"", ok"')
  })
})

describe('image findings have no line', () => {
  const imagePack = parsePack(
    JSON.parse(
      readFileSync(
        new URL('./fixtures/image-pack.json', import.meta.url),
        'utf8',
      ),
    ),
  )

  test('the brief never writes :0 or a "0:" line number', () => {
    const brief = briefMarkdown(imagePack)
    expect(brief).not.toContain(':0')
    expect(brief).not.toMatch(/^0: /m)
    expect(brief).toContain(
      'ig-post-01.png\n\nRegion: x 20% · y 30% · 60% × 40%',
    )
  })

  test('a whole-canvas region is written without a box', () => {
    const brief = briefMarkdown(imagePack)
    expect(brief).not.toContain('Region: x 0% · y 0% · 100% × 100%')
  })

  test('the CSV leaves the line cell empty for an image task', () => {
    const lines = tasksCsv(imagePack).trimEnd().split('\n')
    expect(lines[1]?.split(',')[4]).toBe('')
    expect(tasksCsv(imagePack)).not.toContain(':0')
  })

  test('a code task keeps its line number', () => {
    const line = tasksCsv(pack).trimEnd().split('\n')[1]?.split(',')[4]
    expect(line).toMatch(/^\d+$/)
    expect(line).not.toBe('0')
  })
})

describe('text reports', () => {
  const text = parsePack(
    JSON.parse(
      readFileSync(
        new URL('./fixtures/text-pack.json', import.meta.url),
        'utf8',
      ),
    ),
  )

  test('the brief says what the score is not, the weights and the corrections', () => {
    const brief = briefMarkdown(text)
    expect(brief).toContain('scored this text')
    expect(brief).toContain('not proof that a model wrote')
    expect(brief).toContain('17.2% of the score')
    expect(brief).toContain('"En conclusión, el" -> "El"')
  })

  test('the CSV carries the weight and the correction of each task', () => {
    const row = tasksCsv(text)
      .split('\n')
      .find((line) => line.includes('phrasing/signpost'))
    expect(row).toContain(',10.4,')
    expect(row).toContain('Es importante destacar que un')
  })
})
