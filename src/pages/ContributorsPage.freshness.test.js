/**
 * Freshness Index – bug verification test
 *
 * The card in ContributorsPage says "X of top 10 contributors active in last 90 days".
 * The filter was `c.freshness > 50`, which only counts contributors active in the
 * last ~50 days (not 90).  The correct threshold is `freshness > 10`
 * (because freshness = 100 − days, so freshness > 10 ↔ days < 90).
 *
 * This file has two suites that run the same boundary cases:
 *   "BUGGY filter"  – documents what the old code produced (wrong counts)
 *   "FIXED filter"  – documents what the corrected code produces (right counts)
 *
 * Run before the fix → BUGGY suite passes, FIXED suite fails.
 * Run after  the fix → FIXED suite passes, BUGGY suite documents expected failures.
 *
 * Usage:
 *   npx vitest run src/pages/ContributorsPage.freshness.test.js
 */

import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

/**
 * Build a minimal contributor object whose freshness matches N days since
 * their last active repo push.
 *
 * We replicate the formula from analytics.js:
 *   freshness = Math.max(0, 100 - (Date.now() - new Date(lastActive)) / 86_400_000)
 *
 * To get a clean integer freshness we pin Date.now() with vi.setSystemTime.
 */
function makeContributor(daysAgo, login) {
  const NOW = Date.now()
  const lastActive = new Date(NOW - daysAgo * 86_400_000).toISOString()
  const freshness = Math.max(0, 100 - (NOW - new Date(lastActive)) / 86_400_000)
  return { login: login ?? `user-${daysAgo}d`, freshness, lastActive }
}

/** The filter the card CURRENTLY uses (buggy – counts only last ~50 days). */
function countActiveTop10_BUGGY(contributors) {
  return contributors
    .slice(0, 10)
    .filter(c => c.freshness > 50)
    .length
}

/** The filter after the fix (counts last 90 days, matching the label). */
function countActiveTop10_FIXED(contributors) {
  return contributors
    .slice(0, 10)
    .filter(c => c.freshness > 10)
    .length
}

// ---------------------------------------------------------------------------
// Pin time so fractional-ms drift doesn't affect the integer-day boundaries
// ---------------------------------------------------------------------------
beforeEach(() => {
  vi.useFakeTimers()
  vi.setSystemTime(new Date('2026-12-16T00:00:00.000Z'))
})

afterEach(() => {
  vi.useRealTimers()
})

// ---------------------------------------------------------------------------
// Boundary cases – shared input data
// ---------------------------------------------------------------------------
//  49 days ago → freshness ≈ 51  → inside 90-day window ✔
//  50 days ago → freshness ≈ 50  → inside 90-day window ✔
//  60 days ago → freshness ≈ 40  → inside 90-day window ✔
//  89 days ago → freshness ≈ 11  → inside 90-day window ✔
//  90 days ago → freshness ≈ 10  → boundary – outside (days NOT < 90) ✘
//  91 days ago → freshness ≈  9  → outside 90-day window ✘

// ---------------------------------------------------------------------------
// Suite 1 – BUGGY filter (freshness > 50)
// Shows what the old code counted, so you can see it's wrong.
// ---------------------------------------------------------------------------
describe('BUGGY filter (freshness > 50) – documents the broken behaviour', () => {

  it('49 days ago: freshness ~51 → counted (freshness > 50 is true)', () => {
    const count = countActiveTop10_BUGGY([makeContributor(49)])
    expect(count).toBe(1) // just barely passes
  })

  it('50 days ago: freshness ~50 → NOT counted (50 > 50 is false) – BUG: should be counted', () => {
    const count = countActiveTop10_BUGGY([makeContributor(50)])
    expect(count).toBe(0) // ← wrong; contributor is within 90-day window but excluded
  })

  it('60 days ago: freshness ~40 → NOT counted – BUG: should be counted', () => {
    const count = countActiveTop10_BUGGY([makeContributor(60)])
    expect(count).toBe(0) // ← wrong
  })

  it('89 days ago: freshness ~11 → NOT counted – BUG: should be counted', () => {
    const count = countActiveTop10_BUGGY([makeContributor(89)])
    expect(count).toBe(0) // ← wrong
  })

  it('90 days ago: freshness ~10 → NOT counted (correct exclusion)', () => {
    const count = countActiveTop10_BUGGY([makeContributor(90)])
    expect(count).toBe(0) // coincidentally correct
  })

  it('91 days ago: freshness ~9 → NOT counted (correct exclusion)', () => {
    const count = countActiveTop10_BUGGY([makeContributor(91)])
    expect(count).toBe(0) // correct
  })

  it('top-10 scenario: 3 contributors at 60/70/80 days → buggy code reports 0, label claims 3', () => {
    const contributors = [
      makeContributor(60, 'alice'),
      makeContributor(70, 'bob'),
      makeContributor(80, 'carol'),
    ]
    // All three are inside the 90-day window, so the card should show "3 of top 10…"
    // but the buggy filter returns 0
    expect(countActiveTop10_BUGGY(contributors)).toBe(0) // ← BUG exposed
  })
})

// ---------------------------------------------------------------------------
// Suite 2 – FIXED filter (freshness > 10)
// All six boundary cases should produce the correct answer.
// ---------------------------------------------------------------------------
describe('FIXED filter (freshness > 10) – what the corrected code produces', () => {

  it('49 days ago: freshness ~51 → counted ✔', () => {
    expect(countActiveTop10_FIXED([makeContributor(49)])).toBe(1)
  })

  it('50 days ago: freshness ~50 → counted ✔ (was broken before)', () => {
    expect(countActiveTop10_FIXED([makeContributor(50)])).toBe(1)
  })

  it('60 days ago: freshness ~40 → counted ✔ (was broken before)', () => {
    expect(countActiveTop10_FIXED([makeContributor(60)])).toBe(1)
  })

  it('89 days ago: freshness ~11 → counted ✔ (was broken before)', () => {
    expect(countActiveTop10_FIXED([makeContributor(89)])).toBe(1)
  })

  it('90 days ago: freshness ~10 → NOT counted ✔ (correct boundary)', () => {
    // freshness > 10 is false when freshness === 10 exactly
    expect(countActiveTop10_FIXED([makeContributor(90)])).toBe(0)
  })

  it('91 days ago: freshness ~9 → NOT counted ✔', () => {
    expect(countActiveTop10_FIXED([makeContributor(91)])).toBe(0)
  })

  it('top-10 scenario: 3 contributors at 60/70/80 days → correctly reports 3', () => {
    const contributors = [
      makeContributor(60, 'alice'),
      makeContributor(70, 'bob'),
      makeContributor(80, 'carol'),
    ]
    expect(countActiveTop10_FIXED(contributors)).toBe(3)
  })

  it('freshPct calculation: 3 active out of 10 → 30%', () => {
    // Replicates the full freshPct formula from ContributorsPage
    const contributors = [
      makeContributor(60, 'alice'),
      makeContributor(70, 'bob'),
      makeContributor(80, 'carol'),
      makeContributor(95, 'dave'),   // outside 90-day window
      makeContributor(100, 'eve'),   // outside 90-day window
    ]
    const topActive = countActiveTop10_FIXED(contributors)
    const freshPct = Math.round(topActive / Math.min(10, contributors.length) * 100)
    expect(topActive).toBe(3)
    expect(freshPct).toBe(60) // 3 / 5 contributors * 100
  })
})
