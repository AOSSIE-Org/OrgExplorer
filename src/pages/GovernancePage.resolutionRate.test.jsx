import React from 'react'
import { describe, it, expect, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import GovernancePage from './GovernancePage'

vi.mock('../context/AppContext', () => ({
  useApp: () => ({
    orgs: [{ login: 'org' }],
    model: { allRepos: [{ id: 1, name: 'repo', orgLogin: 'org', healthScore: 50, license: {} }] },
    issuesData: {
      'org/repo': [
        { id: 1, state: 'closed', created_at: '2026-01-01T00:00:00Z' },
        { id: 2, state: 'open', created_at: '2026-01-01T00:00:00Z' },
        { id: 3, state: 'closed', created_at: '2026-01-01T00:00:00Z', pull_request: {} },
        { id: 4, state: 'closed', created_at: '2026-01-01T00:00:00Z', pull_request: {} },
      ],
    },
    auditComplete: true,
    govLoading: false,
    loading: false,
    runAudit: vi.fn(),
    runGovernanceAnalysis: vi.fn(),
    staleRepoStats: [],
  }),
}))
vi.mock('../components/AnalysisBanner', () => ({ default: () => null }))

describe('Governance issue resolution rate', () => {
  it('does not count pull requests as issues', () => {
    render(<MemoryRouter><GovernancePage /></MemoryRouter>)

    expect(screen.getByText('50%')).toBeInTheDocument()
    expect(screen.queryByText('75%')).not.toBeInTheDocument()
  })
})
