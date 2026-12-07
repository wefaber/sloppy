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
    expect(lines[0]).toBe('id,rule,severity,file,line,excerpt,fix')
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
