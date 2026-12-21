import { describe, expect, it } from 'vitest'
import { governanceScore } from './governanceScore'

const now = Date.UTC(2026, 5, 1)
const daysAgo = days => new Date(now - days * 86_400_000).toISOString()
const repo = { orgLogin: 'example', name: 'library', busFactor: { factor: 2 }, license: {}, pushed_at: daysAgo(90) }

describe('governance score', () => {
  it('scores five independent signals and excludes pull requests from issue responsiveness', () => {
    const items = [
      { state: 'open', updated_at: daysAgo(89) },
      { state: 'open', updated_at: daysAgo(90) },
      { state: 'closed', updated_at: daysAgo(95) },
      { state: 'closed', pull_request: {} },
      { state: 'open', pull_request: {} },
    ]
    const card = governanceScore(repo, items, now, { README: true, SECURITY: false, CONTRIBUTING: false })
    expect(card.signals.map(signal => signal.value)).toEqual([50, 50, 50, 50, 50])
    expect(card.score).toBe(50)
  })

  it.each([undefined, []])('excludes missing or empty samples from the denominator', items => {
    const card = governanceScore(repo, items, now)
    expect(card.coverage).toBe(3)
    expect(card.score).toBe(67)
    expect(card.signals.slice(3).map(signal => signal.value)).toEqual([null, null])
  })

  it('gives each measured signal one fifth of a complete score', () => {
    const card = governanceScore({ ...repo, busFactor: { factor: 1 }, pushed_at: daysAgo(0) }, [
      { state: 'open', updated_at: daysAgo(100) }, { state: 'open', pull_request: {} },
    ], now)
    expect(card.signals.map(signal => signal.value)).toEqual([0, 100, 100, 0, 0])
    expect(card.score).toBe(40)
  })

  it('keeps missing evidence distinct from a measured zero', () => {
    expect(governanceScore({}, [{ state: 'open', updated_at: 'invalid' }], now).score).toBeNull()
    const card = governanceScore({ ...repo, busFactor: { factor: 1 }, license: null, pushed_at: daysAgo(200) }, [], now)
    expect(card.score).toBe(0)
    expect(card.coverage).toBe(3)
  })

  it('caps future push dates and high bus factors and omits unknown file checks', () => {
    const card = governanceScore({ ...repo, pushed_at: daysAgo(-1), busFactor: { factor: 5 } }, [], now, { README: null })
    expect(card.score).toBe(100)
  })
})
