import { describe, expect, test } from 'bun:test'
import { MAX_IMAGES, MAX_IMAGE_BYTES, planUpload } from './upload.ts'

const file = (name: string, size = 1024) => ({ name, size })
const MB = 1024 * 1024

describe('planUpload', () => {
  test('one .json is a report', () => {
    const plan = planUpload([file('slop-report.json')])
    expect(plan.kind).toBe('report')
  })

  test('designs are images, up to the limit', () => {
    const many = Array.from({ length: MAX_IMAGES }, (_, index) =>
      file(`d-${index}.PNG`),
    )
    expect(planUpload(many).kind).toBe('images')
    expect(
      planUpload([file('a.jpg'), file('b.jpeg'), file('c.webp')]).kind,
    ).toBe('images')
  })

  test('too many designs say how many and what the limit is', () => {
    const plan = planUpload(
      Array.from({ length: MAX_IMAGES + 1 }, (_, index) =>
        file(`d-${index}.png`),
      ),
    )
    expect(plan.kind).toBe('error')
    if (plan.kind === 'error')
      expect(plan.message).toContain(`${MAX_IMAGES + 1}`)
  })

  test('a design over the size limit names the file', () => {
    const plan = planUpload([file('huge.png', MAX_IMAGE_BYTES + 1)])
    expect(plan.kind).toBe('error')
    if (plan.kind === 'error') {
      expect(plan.message).toContain('huge.png')
      expect(plan.message).toContain(`${MAX_IMAGE_BYTES / MB} MB`)
    }
  })

  test('anything else is refused in one sentence', () => {
    expect(planUpload([]).kind).toBe('error')
    expect(planUpload([file('notes.txt')]).kind).toBe('error')
    expect(planUpload([file('a.png'), file('b.json')]).kind).toBe('error')
  })
})
