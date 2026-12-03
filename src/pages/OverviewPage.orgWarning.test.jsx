import React from 'react'
import { describe, it, expect, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import OverviewPage from './OverviewPage'

const app = vi.hoisted(() => ({ state: {} }))
vi.mock('../context/AppContext', () => ({ useApp: () => app.state }))
vi.mock('../context/ThemeContext', () => ({ useTheme: () => ({ theme: 'dark' }) }))
vi.mock('../components/AnalysisBanner', () => ({ default: () => null }))
vi.mock('../components/SocialShareButton', () => ({ default: () => null }))
vi.mock('../components/RepositoryCreationTimeline', () => ({ default: () => null }))

function renderPage(repos, chips = []) {
  const totalRepos = repos.map((r, i) => ({
    id: i, name: `repo-${i}`, orgLogin: 'AOSSIE-Org', healthScore: 50,
    stargazers_count: 0, forks_count: 0, ...r,
  }))
  app.state = {
    orgs: [{ login: 'AOSSIE-Org' }],
    model: { totalRepos, allRepos: totalRepos },
    totalRepo: totalRepos.length, isComplete: true, loading: false,
  }
  return render(
    <MemoryRouter initialEntries={[{ pathname: '/', state: { chips } }]}>
      <OverviewPage />
    </MemoryRouter>
  )
}

describe('Overview organization load warning', () => {
  it('shows no warning for the same org typed in different cases', () => {
    renderPage([{}], ['aossie-org', 'AOSSIE-Org'])

    expect(screen.queryByText(/could not be loaded/)).not.toBeInTheDocument()
  })

  it('names only the org that failed to load', () => {
    renderPage([{}], ['aossie-org', 'nope-not-real'])

    expect(screen.getByText(/1 of 2 organizations could not be loaded: nope-not-real\./)).toBeInTheDocument()
  })
})
