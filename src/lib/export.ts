import { isWholeCanvas, regionLabel } from '@/lib/report'
import type { SlopCorrection, SlopFixPack } from '@/lib/pack-types'

/** Pieces a person or an agent takes out of a report: the pack as JSON, the brief as Markdown, the tasks as CSV. */

export interface ExportFile {
  name: string
  mime: string
  text: string
}

/** `E:/Proyectos/faku-org/hello-faku` -> `hello-faku`; a URL gives its host. Safe as a file name. */
export function slugOf(root: string): string {
  const cleaned = root.replace(/^https?:\/\//, '').replace(/[\\/]+$/, '')
  const last = cleaned.split(/[\\/]/).pop() ?? ''
  const slug = last
    .toLowerCase()
    .replace(/[^a-z0-9._-]+/g, '-')
    .replace(/^-+|-+$/g, '')
  return slug || 'report'
}

export function jsonFile(pack: SlopFixPack): ExportFile {
  return {
    name: `slop-report-${slugOf(pack.root)}.json`,
    mime: 'application/json',
    text: `${JSON.stringify(pack, null, 2)}\n`,
  }
}

const fence = (lines: string[]) => ['```', ...lines, '```'].join('\n')

/** What to write instead, in one line: the brief and the CSV say it the same way. */
const change = (correction: SlopCorrection | undefined) =>
  correction
    ? correction.after === ''
      ? `delete "${correction.before}"`
      : `"${correction.before}" -> "${correction.after}"`
    : ''

const NOUN = { code: 'build', image: 'set of designs', text: 'text' } as const

/** Same brief `wefaber-slop --report` writes as `slop-fix.md`, built from the pack alone. */
export function briefMarkdown(pack: SlopFixPack): string {
  const rows = pack.tells
    .map(
      (tell) =>
        `| \`${tell.rule}\` | ${tell.severity} | ${tell.count} (${tell.weight === undefined ? `${Math.round(tell.share * 100)}%` : `${tell.weight}% of the score`}) | ${tell.fix} |`,
    )
    .join('\n')
  const details = pack.tells
    .map((tell, index) => {
      const where = tell.evidence
        .map((item) => {
          const lines = (
            item.context ?? [{ line: item.line, text: item.excerpt }]
          ).map((line) =>
            line.line > 0 ? `${line.line}: ${line.text}` : line.text,
          )
          // an image has no lines: its excerpt is the whole block, with the region where it is
          const box =
            item.region && !isWholeCanvas(item.region)
              ? `\n\nRegion: ${regionLabel(item.region)}`
              : ''
          const fixed = item.correction
            ? `\n\nCorrection: ${change(item.correction)}`
            : ''
          return `${item.file}${box}\n\n${fence(lines)}${fixed}`
        })
        .join('\n\n')
      return `### ${index + 1}. ${tell.rule} · ${tell.severity}

- Tell: ${tell.message}
- Fix: ${tell.fix}
- Found ${tell.count} time(s) in ${tell.files.length} file(s)

${where}`
    })
    .join('\n\n')
  const dismissed =
    pack.dismissed > 0
      ? `, after a local decision model dismissed ${pack.dismissed} false positive(s)`
      : ''

  return `# AI slop: ${pack.root} (${pack.score}/100, ${pack.verdict})

## Context

\`${pack.tool}\` scored this ${NOUN[pack.subject ?? 'code']}: ${pack.counts.tells} tell(s) across ${pack.scanned} scanned file(s)${dismissed}.${pack.limits ? `\n\n${pack.limits}` : ''}

## Task for the agent

${pack.task.rules.map((rule, index) => `${index + 1}. ${rule}`).join('\n')}

Done when: ${pack.task.done}

## Summary

| Tell | Severity | Findings | Fix |
| --- | --- | --- | --- |
${rows}

## Tells and their evidence

${details}
`
}

export function briefFile(pack: SlopFixPack): ExportFile {
  return {
    name: `slop-fix-${slugOf(pack.root)}.md`,
    mime: 'text/markdown',
    text: briefMarkdown(pack),
  }
}

/** A field with a comma, a quote or a line break is quoted, with the quotes doubled. */
const cell = (value: string | number) => {
  const text = String(value)
  return /[",\r\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text
}

/** One row per finding, for a spreadsheet or a ticket import. An image finding has no line: the cell is empty. */
export function tasksCsv(pack: SlopFixPack): string {
  const header = [
    'id',
    'rule',
    'severity',
    'file',
    'line',
    'excerpt',
    'fix',
    'weight',
    'correction',
  ]
  const rows = pack.task.tasks.map((task) =>
    [
      task.id,
      task.rule,
      task.severity,
      task.file,
      task.line > 0 ? task.line : '',
      task.excerpt,
      task.fix,
      task.weight ?? '',
      change(task.correction),
    ]
      .map(cell)
      .join(','),
  )
  return `${[header.join(','), ...rows].join('\n')}\n`
}

export function csvFile(pack: SlopFixPack): ExportFile {
  return {
    name: `slop-tasks-${slugOf(pack.root)}.csv`,
    mime: 'text/csv',
    text: tasksCsv(pack),
  }
}

/** Hands the file to the browser as a download; nothing leaves the page. */
export function download(file: ExportFile): void {
  const url = URL.createObjectURL(
    new Blob([file.text], { type: `${file.mime};charset=utf-8` }),
  )
  const link = document.createElement('a')
  link.href = url
  link.download = file.name
  document.body.append(link)
  link.click()
  link.remove()
  setTimeout(() => URL.revokeObjectURL(url), 0)
}
