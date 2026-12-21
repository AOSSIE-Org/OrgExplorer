import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, act } from '@testing-library/react'
import { AppProvider, useApp } from './AppContext'

const github = vi.hoisted(() => ({
  fetchOrg: vi.fn(),
  fetchRepos: vi.fn(),
  fetchContributors: vi.fn(),
  fetchIssues: vi.fn(),
  fetchPulls: vi.fn(),
  fetchRateLimit: vi.fn(),
}))
vi.mock('../services/github', () => github)

const cache = vi.hoisted(() => ({
  saveAnalysis: vi.fn(),
  loadAnalysis: vi.fn(),
}))
vi.mock('../services/cache', () => cache)

// Exposes the live context value to the test.
let ctx
function Probe() {
  ctx = useApp()
  return null
}

const repoFor = org => ({
  id: `${org}-repo-id`,
  name: `${org}-repo`,
  pushed_at: new Date().toISOString(),
  stargazers_count: 0,
  forks_count: 0,
  watchers_count: 0,
  open_issues_count: 0,
})

describe('AppProvider.explore', () => {
  beforeEach(() => {
    localStorage.clear()
    ctx = undefined
    // Mock call history is not cleared automatically between tests, and the
    // delayed-request tests below wait for calls made by their own run.
    vi.clearAllMocks()

    github.fetchOrg.mockImplementation(async login => ({ login, public_repos: 1 }))
    github.fetchRepos.mockImplementation(async org => [repoFor(org)])
    github.fetchContributors.mockResolvedValue([])
    github.fetchIssues.mockResolvedValue([])
    github.fetchPulls.mockResolvedValue([
      { number: 1, state: 'closed', created_at: '2026-01-01T00:00:00Z', merged_at: '2026-01-02T00:00:00Z' },
    ])
    github.fetchRateLimit.mockResolvedValue(null)

    cache.loadAnalysis.mockResolvedValue(null)
    cache.saveAnalysis.mockResolvedValue(undefined)
  })

  it('drops the pull request data collected for the previous organizations', async () => {
    await act(async () => {
      render(<AppProvider><Probe /></AppProvider>)
    })

    await act(async () => { await ctx.explore(['org-a']) })
    await act(async () => { await ctx.runAdvanceAnalytics() })

    expect(Object.keys(ctx.pullsData)).toEqual(['org-a/org-a-repo'])

    await act(async () => { await ctx.explore(['org-b']) })

    // A new analysis must not carry org-a's pull requests over to org-b:
    // the Analytics page renders whatever is in pullsData under the new org
    // and hides "Collect Advanced Metrics" while it is non-empty.
    expect(ctx.pullsData).toEqual({})
  })

  it('discards pull request data from an analytics run that finishes after a newer exploration started', async () => {
    await act(async () => {
      render(<AppProvider><Probe /></AppProvider>)
    })

    await act(async () => { await ctx.explore(['org-a']) })

    // Hold org-a's pull request fetch open until the test releases it.
    let release
    github.fetchPulls.mockImplementation(() => new Promise(resolve => {
      release = () => resolve([
        { number: 1, state: 'closed', created_at: '2026-01-01T00:00:00Z', merged_at: '2026-01-02T00:00:00Z' },
      ])
    }))

    let run
    await act(async () => {
      run = ctx.runAdvanceAnalytics()
      await vi.waitFor(() => expect(github.fetchPulls).toHaveBeenCalled())
    })

    // The user starts a new exploration from Home while org-a's pull
    // requests are still loading.
    await act(async () => { await ctx.explore(['org-b']) })

    await act(async () => { release(); await run })

    // The late result belongs to org-a and must not be stored under org-b.
    expect(ctx.pullsData).toEqual({})
  })

  it('discards results when a newer exploration starts while the analytics run is still re-exploring', async () => {
    await act(async () => {
      render(<AppProvider><Probe /></AppProvider>)
    })

    await act(async () => { await ctx.explore(['org-a']) })

    // Without a PAT, runAdvanceAnalytics re-explores before fetching pull
    // requests. Hold that re-exploration of org-a open until released.
    let releaseOrg
    github.fetchOrg.mockImplementation(login => login === 'org-a'
      ? new Promise(resolve => { releaseOrg = () => resolve({ login, public_repos: 1 }) })
      : Promise.resolve({ login, public_repos: 1 }))

    let run
    await act(async () => {
      run = ctx.runAdvanceAnalytics()
      await vi.waitFor(() => expect(releaseOrg).toBeDefined())
    })

    // A newer exploration completes while org-a is still being re-explored.
    await act(async () => { await ctx.explore(['org-b']) })

    await act(async () => { releaseOrg(); await run })

    // The run belongs to the superseded org-a exploration and must not
    // store its pull requests under org-b.
    expect(ctx.pullsData).toEqual({})
  })
})
