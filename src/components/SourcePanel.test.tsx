import { describe, expect, test } from 'bun:test'
import { renderToStaticMarkup } from 'react-dom/server'
import { SourcePanel } from '@/components/SourcePanel'

const panel = (errors: { error?: string; textError?: string }) =>
  renderToStaticMarkup(
    <SourcePanel
      onFiles={() => {}}
      onUrl={() => {}}
      onText={() => {}}
      onSample={() => {}}
      onSampleImage={() => {}}
      error={errors.error ?? null}
      textError={errors.textError}
    />,
  )

describe('SourcePanel', () => {
  test('asks for a text and says what the score is not', () => {
    const html = panel({})
    expect(html).toContain('for="report-text"')
    expect(html).toContain('No prueba que lo haya escrito una IA')
    expect(html).not.toContain('aria-invalid')
  })

  test('an error shows next to the field it is about, and marks only that one', () => {
    const text = panel({ textError: 'El kit no tiene el modo texto.' })
    expect(text.indexOf('El kit no tiene')).toBeGreaterThan(
      text.indexOf('id="report-text"'),
    )
    expect(text.match(/aria-invalid="true"/g)?.length).toBe(1)

    const url = panel({ error: 'No se pudo leer.' })
    expect(url.indexOf('No se pudo leer.')).toBeLessThan(
      url.indexOf('id="report-text"'),
    )
    expect(url.match(/aria-invalid="true"/g)?.length).toBe(1)
  })
})
