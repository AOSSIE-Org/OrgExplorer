import React from 'react'
import { fireEvent, render, screen, within } from '@testing-library/react'
import { expect, it, vi } from 'vitest'
import ScorecardView from './GovernanceScorecards'
import { fetchGovernanceFiles } from '../services/github'
import GovernancePage from '../pages/GovernancePage'
import { useApp } from '../context/AppContext'

vi.mock('../services/github', () => ({ fetchGovernanceFiles: vi.fn() }))
vi.mock('../context/AppContext', () => ({ useApp: vi.fn() }))

function GovernanceScorecards(props) {
  const [audits, setAudits] = React.useState({})
  return <ScorecardView {...props} audits={audits} setAudits={setAudits} />
}

it('keeps same-named repositories separate and excludes partial scores from the summary', () => {
  const repo = { name: 'app', license: {}, busFactor: { factor: 3 }, pushed_at: new Date().toISOString() }
  const repos = ['one', 'two'].map(orgLogin => ({ ...repo, orgLogin }))
  const issuesData = { 'two/app': [{ state: 'open', updated_at: repo.pushed_at }, { state: 'closed', pull_request: {} }] }
  render(<GovernanceScorecards repos={repos} issuesData={issuesData} query="" />)
  expect(screen.getByText(/1 of 2 repositories have all five signals/)).toHaveTextContent('Average governance score: 100/100')
  expect(within(screen.getByText('one/app').closest('article')).getAllByText('Unavailable')).toHaveLength(2)
  expect(screen.queryByRole('button', { name: 'Check community files' })).toBeNull()
})

it('paginates results and keeps filtered matches visible', () => {
  const repos = Array.from({ length: 11 }, (_, n) => ({ orgLogin: 'org', name: String(n).padStart(2, '0') }))
  const { rerender } = render(<GovernanceScorecards repos={repos} query="" />)
  fireEvent.click(screen.getByText('Next'))
  expect(screen.getByText('org/10')).toBeVisible()
  rerender(<GovernanceScorecards repos={repos} query="org/01" />)
  expect(screen.getByText('org/01')).toBeVisible()
  expect(screen.queryByText('org/10')).toBeNull()
})

it('retains a successful file check and score across organization filter changes after a retry', async () => {
  fetchGovernanceFiles.mockRejectedValueOnce(new Error()).mockResolvedValueOnce({ README: true, SECURITY: false })
  const repo = { id: 1, name: 'app', orgLogin: 'org', license: null }
  useApp.mockReturnValue({ orgs: [{ login: 'org' }, { login: 'other' }], model: { allRepos: [repo], totalRepos: [repo] },
    issuesData: {}, staleRepoStats: [], pat: 'test', auditComplete: true })
  render(<GovernancePage />)
  fireEvent.click(screen.getByRole('button', { name: 'Health Scorecard' }))
  fireEvent.click(screen.getByText('Check community files'))
  expect(await screen.findByRole('status')).toHaveTextContent('Try again')
  fireEvent.click(screen.getByText('Check community files'))
  expect(await screen.findByText(/README: found/)).toHaveTextContent('SECURITY: missing')
  const filter = screen.getByRole('combobox', { name: 'Filter stats by organization' })
  fireEvent.change(filter, { target: { value: 'other' } })
  expect(screen.queryByText('33/100')).toBeNull()
  fireEvent.change(filter, { target: { value: 'org' } })
  expect(screen.getByText('33/100')).toBeVisible()
  expect(screen.getByText(/README: found/)).toHaveTextContent('SECURITY: missing')
  expect(fetchGovernanceFiles).toHaveBeenCalledTimes(2)
  expect(screen.queryByText('Check community files')).toBeNull()
})
