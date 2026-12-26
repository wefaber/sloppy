import { describe, expect, test } from 'bun:test'
import {
  Gate,
  RateLimiter,
  SafeError,
  TtlCache,
  clientKey,
  parseTarget,
  publicError,
  readJson,
} from './guard.ts'

describe('readJson', () => {
  const post = (body: string) =>
    new Request('http://localhost/api/text', { method: 'POST', body })
  const status = async (body: string, max = 100) => {
    try {
      await readJson(post(body), max)
      return 200
    } catch (error) {
      return error instanceof SafeError ? error.status : 0
    }
  }

  test('reads an object and refuses anything else', async () => {
    expect(await readJson(post('{"text":"hola"}'), 100)).toEqual({
      text: 'hola',
    })
    expect(await status('hola')).toBe(400)
    expect(await status('[1]')).toBe(400)
    expect(await status('null')).toBe(400)
  })

  test('a body over the limit is refused, in bytes and not in characters', async () => {
    expect(await status(JSON.stringify({ text: 'a'.repeat(200) }))).toBe(413)
    expect(await status(JSON.stringify({ text: 'ñ'.repeat(60) }))).toBe(413)
  })
})

describe('parseTarget', () => {
  test('adds https to what a person types', () => {
    expect(parseTarget('wefaber.net')).toBe('https://wefaber.net/')
    expect(parseTarget(' https://jobit.uy/empleo ')).toBe(
      'https://jobit.uy/empleo',
    )
  })

  test('refuses what is not a public web page, with a reason', () => {
    for (const raw of [
      '',
      'file:///etc/passwd',
      'ftp://wefaber.net',
      'javascript:alert(1)',
      'https://user:pass@wefaber.net',
      `https://wefaber.net/${'a'.repeat(3000)}`,
      'http://',
    ])
      expect(() => parseTarget(raw)).toThrow(SafeError)
  })
})

describe('publicError', () => {
  test('never repeats a host or an address', () => {
    const shown = publicError(
      new Error('@wefaber/slop: not reading a private host (10.0.0.5)'),
    )
    expect(shown.status).toBe(400)
    expect(shown.message).not.toContain('10.0.0.5')
    expect(
      publicError(new Error('connect ECONNREFUSED 10.1.1.1:80')).message,
    ).toBe('No se pudo leer la página.')
  })

  test('says what happened when it is safe to say it', () => {
    expect(publicError(new Error('x answered 503')).message).toBe(
      'La página respondió 503.',
    )
    const timeout = new Error('timed out')
    timeout.name = 'TimeoutError'
    expect(publicError(timeout).status).toBe(504)
  })
})

describe('RateLimiter', () => {
  test('lets `limit` through per window, then says when to come back', () => {
    const limiter = new RateLimiter(3, 60_000)
    const t = 1_000_000
    expect(limiter.check('a', t)).toBeNull()
    expect(limiter.check('a', t + 1)).toBeNull()
    expect(limiter.check('a', t + 2)).toBeNull()
    expect(limiter.check('a', t + 3)).toBe(60)
    expect(limiter.check('b', t + 3)).toBeNull()
    expect(limiter.check('a', t + 60_001)).toBeNull()
  })

  test('a flood of keys does not grow without limit', () => {
    const limiter = new RateLimiter(1, 60_000, 50)
    for (let index = 0; index < 500; index++) limiter.check(`k${index}`, 1000)
    expect(
      (limiter as unknown as { hits: Map<string, number[]> }).hits.size,
    ).toBeLessThanOrEqual(50)
  })
})

describe('TtlCache', () => {
  test('keeps a value for its time and reports its age', () => {
    const cache = new TtlCache<string>(1000)
    cache.set('a', 'x', 0)
    expect(cache.get('a', 400)).toEqual({ value: 'x', age: 400 })
    expect(cache.get('a', 1000)).toBeNull()
  })

  test('drops the oldest past its size', () => {
    const cache = new TtlCache<number>(10_000, 2)
    cache.set('a', 1, 0)
    cache.set('b', 2, 1)
    cache.set('c', 3, 2)
    expect(cache.get('a', 3)).toBeNull()
    expect(cache.get('c', 3)?.value).toBe(3)
  })
})

describe('Gate', () => {
  test('refuses past its concurrency and frees the slot after', async () => {
    const gate = new Gate(1)
    let release = () => {}
    const first = gate.run(
      () => new Promise<void>((resolve) => (release = resolve)),
    )
    await expect(gate.run(async () => 1)).rejects.toThrow('muchos análisis')
    release()
    await first
    await expect(gate.run(async () => 2)).resolves.toBe(2)
  })
})

describe('clientKey', () => {
  test('trusts only the header nginx sets', () => {
    expect(clientKey(new Headers({ 'x-real-ip': '203.0.113.9' }))).toBe(
      '203.0.113.9',
    )
    expect(clientKey(new Headers({ 'x-forwarded-for': '1.2.3.4' }))).toBe(
      'direct',
    )
  })
})
