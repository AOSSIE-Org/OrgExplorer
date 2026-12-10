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

describe('Overview language distribution', () => {
  it('works out percentages from all repositories, not only the top seven languages', () => {
    const languages = ['JavaScript', 'JavaScript', 'Python', 'Go', 'Rust', 'Dart', 'C', 'Java', 'Ruby', null]
    renderPage(languages.map(language => ({ language })))

    expect(screen.getByText('20%')).toBeInTheDocument()
    expect(screen.queryByText('25%')).not.toBeInTheDocument()
  })
})
