import { describe, expect, test } from 'bun:test'
import {
  isPackUrl,
  resolveReportUrl,
  searchFor,
  urlFromSearch,
} from './source.ts'

const origin = 'http://localhost:5177'

describe('resolveReportUrl', () => {
  test('keeps an http(s) URL as it is', () => {
    expect(resolveReportUrl('https://jobit.uy/slop-report.json', origin)).toBe(
      'https://jobit.uy/slop-report.json',
    )
    expect(resolveReportUrl('http://127.0.0.1:8787/report.json', origin)).toBe(
      'http://127.0.0.1:8787/report.json',
    )
  })

  test('resolves a path against the page', () => {
    expect(resolveReportUrl('/out/slop-report.json', origin)).toBe(
      'http://localhost:5177/out/slop-report.json',
    )
    expect(resolveReportUrl('./slop-report.json', origin)).toBe(
      'http://localhost:5177/slop-report.json',
    )
  })

  test('assumes https for a bare host', () => {
    expect(resolveReportUrl('jobit.uy/slop-report.json', origin)).toBe(
      'https://jobit.uy/slop-report.json',
    )
  })

  test('refuses what the browser cannot read', () => {
    expect(() => resolveReportUrl('', origin)).toThrow('Pegá la URL')
    expect(() =>
      resolveReportUrl('file:///C:/out/report.json', origin),
    ).toThrow('Sólo http y https')
    expect(() => resolveReportUrl('javascript:alert(1)', origin)).toThrow(
      'Sólo http y https',
    )
    expect(() => resolveReportUrl('no es una url', origin)).toThrow(
      'No parece una URL',
    )
  })
})

describe('isPackUrl', () => {
  test('a report is read as it is; a page has to be analyzed', () => {
    expect(isPackUrl('https://jobit.uy/slop-report.json')).toBe(true)
    expect(isPackUrl('/out/slop-report.json?v=2')).toBe(true)
    expect(isPackUrl('wefaber.net')).toBe(false)
    expect(isPackUrl('https://wefaber.net/')).toBe(false)
    expect(isPackUrl('https://wefaber.net/report.json.html')).toBe(false)
  })
})

describe('the URL lives in the page', () => {
  test('reads ?report and writes it back', () => {
    const url = 'https://jobit.uy/slop-report.json'
    expect(urlFromSearch(searchFor(url))).toBe(url)
    expect(urlFromSearch('')).toBe('')
  })
})
