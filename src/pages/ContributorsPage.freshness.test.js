/**
 * Freshness Index – regression tests
 *
 * These tests import the PRODUCTION selector functions exported from
 * ContributorsPage.jsx.  If the threshold is ever reverted to > 50 (or any
 * other wrong value), the tests that check 50/60/89-day contributors will
 * fail immediately — no local copy is involved.
 *
 * Boundary cases tested:
 *   49 days  → freshness ~51  → inside 90-day window  → counted
 *   50 days  → freshness ~50  → inside 90-day window  → counted   (was broken)
 *   60 days  → freshness ~40  → inside 90-day window  → counted   (was broken)
 *   89 days  → freshness ~11  → inside 90-day window  → counted   (was broken)
 *   90 days  → freshness ~10  → boundary (days NOT < 90) → NOT counted
 *   91 days  → freshness ~9   → outside window          → NOT counted
 *
 * Top-10 cap: 15-contributor list verifies only the first 10 are considered.
 */

import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { countFreshTop10, computeFreshPct } from './ContributorsPage'

// ---------------------------------------------------------------------------
// Pin time so the freshness arithmetic produces exact integers at boundaries
// ---------------------------------------------------------------------------
beforeEach(() => {
  vi.useFakeTimers()
  vi.setSystemTime(new Date('2026-12-16T00:00:00.000Z'))
})

afterEach(() => {
  vi.useRealTimers()
})

// ---------------------------------------------------------------------------
// Helper – build a minimal contributor whose freshness matches N days ago,
// replicating the formula in analytics.js:
//   freshness = Math.max(0, 100 - (Date.now() - new Date(lastActive)) / 86_400_000)
// ---------------------------------------------------------------------------
function contrib(daysAgo, login) {
  const lastActive = new Date(Date.now() - daysAgo * 86_400_000).toISOString()
  const freshness = Math.max(0, 100 - (Date.now() - new Date(lastActive)) / 86_400_000)
  return { login: login ?? `user-${daysAgo}d`, freshness }
}

// ---------------------------------------------------------------------------
// countFreshTop10 – boundary tests
// ---------------------------------------------------------------------------
describe('countFreshTop10 – 90-day window boundary', () => {

  it('counts a contributor last active 49 days ago (freshness ~51)', () => {
    expect(countFreshTop10([contrib(49)])).toBe(1)
  })

  it('counts a contributor last active 50 days ago (freshness ~50) – was broken with > 50', () => {
    expect(countFreshTop10([contrib(50)])).toBe(1)
  })

  it('counts a contributor last active 60 days ago (freshness ~40) – was broken with > 50', () => {
    expect(countFreshTop10([contrib(60)])).toBe(1)
  })

  it('counts a contributor last active 89 days ago (freshness ~11) – was broken with > 50', () => {
    expect(countFreshTop10([contrib(89)])).toBe(1)
  })

  it('does NOT count a contributor last active exactly 90 days ago (freshness ~10 – boundary)', () => {
    // freshness > 10 is false when freshness === 10, so 90 days is excluded
    expect(countFreshTop10([contrib(90)])).toBe(0)
  })

  it('does NOT count a contributor last active 91 days ago (freshness ~9)', () => {
    expect(countFreshTop10([contrib(91)])).toBe(0)
  })

})

// ---------------------------------------------------------------------------
// countFreshTop10 – top-10 cap
// 15 contributors: positions 1-10 are within 90 days, positions 11-15 are not
// Only the first 10 (by array order = sort order from analytics.js) count.
// ---------------------------------------------------------------------------
describe('countFreshTop10 – top-10 cap with 15 contributors', () => {

  it('counts exactly 10 when all 15 are fresh – cap stops at 10', () => {
    const all15Fresh = Array.from({ length: 15 }, (_, i) => contrib(10, `user-${i}`))
    expect(countFreshTop10(all15Fresh)).toBe(10)
  })

  it('counts only fresh contributors inside the top 10, ignores positions 11-15', () => {
    // Positions 1-7: active within 90 days
    // Positions 8-10: older than 90 days (should be excluded)
    // Positions 11-15: active within 90 days (should be ignored — outside top 10)
    const contributors = [
      ...Array.from({ length: 7 },  (_, i) => contrib(30, `fresh-${i}`)),   // 1-7
      ...Array.from({ length: 3 },  (_, i) => contrib(95, `stale-${i}`)),   // 8-10
      ...Array.from({ length: 5 },  (_, i) => contrib(20, `beyond-${i}`)),  // 11-15
    ]
    expect(countFreshTop10(contributors)).toBe(7) // only positions 1-7 pass
  })

  it('returns 0 when the top 10 are all stale even if positions 11+ are fresh', () => {
    const contributors = [
      ...Array.from({ length: 10 }, (_, i) => contrib(95, `stale-${i}`)),
      ...Array.from({ length: 5 },  (_, i) => contrib(10, `fresh-${i}`)),
    ]
    expect(countFreshTop10(contributors)).toBe(0)
  })

})

// ---------------------------------------------------------------------------
// computeFreshPct – percentage calculation
// ---------------------------------------------------------------------------
describe('computeFreshPct', () => {

  it('returns 0 when there are no contributors', () => {
    expect(computeFreshPct(0, 0)).toBe(0)
  })

  it('returns 100 when all 10 top contributors are active', () => {
    expect(computeFreshPct(10, 10)).toBe(100)
  })

  it('returns 50 when 5 of the top 10 are active', () => {
    expect(computeFreshPct(5, 10)).toBe(50)
  })

  it('uses total as denominator when org has fewer than 10 contributors', () => {
    // 3 active out of only 5 total contributors → 3/5 = 60%
    expect(computeFreshPct(3, 5)).toBe(60)
  })

  it('caps denominator at 10 even when total exceeds 10', () => {
    // 7 active, 50 total contributors → denominator is min(10,50)=10 → 70%
    expect(computeFreshPct(7, 50)).toBe(70)
  })

})
