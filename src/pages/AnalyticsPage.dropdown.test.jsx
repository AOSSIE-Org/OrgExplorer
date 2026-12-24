import React from 'react'
import { describe, it, expect, vi } from 'vitest'
import { render, screen, within, fireEvent } from '@testing-library/react'
import AnalyticsPage from './AnalyticsPage'

const mockUseApp = vi.fn()

vi.mock('../context/AppContext', () => ({
  useApp: () => mockUseApp(),
}))

vi.mock('recharts', () => {
  const Mock = ({ children }) => <div>{children}</div>
  return {
    AreaChart: ({ data, children }) => <div data-testid="area-chart" data-series={JSON.stringify(data)}>{children}</div>,
    Area: Mock,
    XAxis: Mock,
    YAxis: Mock,
    CartesianGrid: Mock,
    Tooltip: Mock,
    Legend: Mock,
    ResponsiveContainer: Mock,
    PieChart: Mock,
    Pie: Mock,
    Cell: Mock,
    RadialBarChart: Mock,
    RadialBar: Mock,
    PolarAngleAxis: Mock,
  }
})

vi.mock('../hooks/useSortedData', () => ({
  useAdvancedMetrics: (pulls = []) => {
    const merged = pulls.filter(p => p.merged_at).length
    const closed = pulls.filter(p => !p.merged_at && p.state === 'closed').length
    const open = pulls.filter(p => p.state === 'open').length
    return {
      merged,
      open,
      closed,
      rejected: closed,
      avgMergeHours: 0,
      acceptanceRate: pulls.length ? Math.round((merged / pulls.length) * 100) : 0,
    }
  },
}))

describe('AnalyticsPage Organization Filter Dropdown', () => {
  it('populates organization options from pullsData when issuesData is an empty object', () => {
    mockUseApp.mockReturnValue({
      model: {
        repositories: [
          { full_name: 'AOSSIE-Org/OrgExplorer', name: 'OrgExplorer' },
          { full_name: 'Google/guava', name: 'guava' },
        ],
        summary: {},
      },
      issuesData: {},
      pullsData: {
        'AOSSIE-Org/OrgExplorer': [{ id: 1, created_at: '2026-01-01T00:00:00Z' }],
        'Google/guava': [{ id: 2, created_at: '2026-01-02T00:00:00Z' }],
      },
      runAudit: vi.fn(),
      govLoading: false,
      runAdvanceAnalytics: vi.fn(),
      advanceAnalyticsLoading: false,
      advanceAnalyticsComplete: false,
      runFullAnalytics: vi.fn(),
      auditComplete: false,
      loading: false,
      runGovernanceAnalysis: vi.fn(),
      pat: '',
    })

    render(<AnalyticsPage />)

    const selects = screen.getAllByLabelText('Filter stats by organization')
    expect(selects).toHaveLength(2)
    selects.forEach(select => {
      const options = within(select).getAllByRole('option').map(o => o.textContent)
      expect(options).toEqual(['All Organizations', 'AOSSIE-Org', 'Google'])
    })
  })

  it('populates organization options from issuesData when issuesData is non-empty', () => {
    mockUseApp.mockReturnValue({
      model: {
        repositories: [
          { full_name: 'AOSSIE-Org/OrgExplorer', name: 'OrgExplorer' },
          { full_name: 'FOSSASIA/open-event-server', name: 'open-event-server' },
        ],
        summary: {},
      },
      issuesData: {
        'AOSSIE-Org/OrgExplorer': [{ id: 10, created_at: '2026-01-01T00:00:00Z' }],
        'FOSSASIA/open-event-server': [{ id: 11, created_at: '2026-01-02T00:00:00Z' }],
      },
      pullsData: {},
      runAudit: vi.fn(),
      govLoading: false,
      runAdvanceAnalytics: vi.fn(),
      advanceAnalyticsLoading: false,
      advanceAnalyticsComplete: false,
      runFullAnalytics: vi.fn(),
      auditComplete: false,
      loading: false,
      runGovernanceAnalysis: vi.fn(),
      pat: '',
    })

    render(<AnalyticsPage />)

    const selects = screen.getAllByLabelText('Filter stats by organization')
    expect(selects).toHaveLength(2)
    selects.forEach(select => {
      const options = within(select).getAllByRole('option').map(o => o.textContent)
      expect(options).toEqual(['All Organizations', 'AOSSIE-Org', 'FOSSASIA'])
    })
  })

  it('preserves organization identity when looking up duplicate repository names in Advanced Analytics', () => {
    mockUseApp.mockReturnValue({
      model: {
        repositories: [
          { full_name: 'OrgA/shared', name: 'shared' },
          { full_name: 'OrgB/shared', name: 'shared' },
        ],
        summary: {},
      },
      issuesData: {},
      pullsData: {
        'OrgA/shared': [
          { id: 1, state: 'closed', merged_at: '2026-01-01T00:00:00Z' },
        ],
        'OrgB/shared': [
          { id: 2, state: 'closed', merged_at: '2026-01-02T00:00:00Z' },
          { id: 3, state: 'closed', merged_at: '2026-01-03T00:00:00Z' },
          { id: 4, state: 'closed', merged_at: null },
        ],
      },
      runAudit: vi.fn(),
      govLoading: false,
      runAdvanceAnalytics: vi.fn(),
      advanceAnalyticsLoading: false,
      advanceAnalyticsComplete: true,
      runFullAnalytics: vi.fn(),
      auditComplete: false,
      loading: false,
      runGovernanceAnalysis: vi.fn(),
      pat: '',
    })

    render(<AnalyticsPage />)

    const orgSelects = screen.getAllByLabelText('Filter stats by organization')
    fireEvent.change(orgSelects[1], { target: { value: 'OrgB' } })

    const repoSelects = screen.getAllByRole('combobox')
    const amRepoSelect = repoSelects.find(select =>
      within(select).queryByRole('option', { name: 'All Repositories' })
    )
    fireEvent.change(amRepoSelect, { target: { value: 'shared' } })

    // OrgB/shared has 2 merged and 1 closed (67.0% acceptance), whereas OrgA/shared has 1 merged (100.0%)
    expect(screen.getByText('67.0')).toBeTruthy()
  })

  it('keeps the selected pull organization available when partial issue data arrives', () => {
    const baseState = {
      model: {
        repositories: [
          { full_name: 'OrgA/repo1', name: 'repo1' },
          { full_name: 'OrgB/repo2', name: 'repo2' },
        ],
        summary: {},
      },
      issuesData: {},
      pullsData: {
        'OrgA/repo1': [{ id: 1, created_at: '2026-01-01T00:00:00Z' }],
        'OrgB/repo2': [{ id: 2, created_at: '2026-01-02T00:00:00Z' }],
      },
      runAudit: vi.fn(),
      govLoading: false,
      runAdvanceAnalytics: vi.fn(),
      advanceAnalyticsLoading: false,
      advanceAnalyticsComplete: false,
      runFullAnalytics: vi.fn(),
      auditComplete: false,
      loading: false,
      runGovernanceAnalysis: vi.fn(),
      pat: '',
    }

    mockUseApp.mockReturnValue(baseState)
    const { rerender } = render(<AnalyticsPage />)

    const orgSelects = screen.getAllByLabelText('Filter stats by organization')
    fireEvent.change(orgSelects[1], { target: { value: 'OrgB' } })
    expect(orgSelects[1].value).toBe('OrgB')

    mockUseApp.mockReturnValue({
      ...baseState,
      issuesData: {
        'OrgA/repo1': [{ id: 10, created_at: '2026-01-01T00:00:00Z', state: 'open' }],
      },
    })
    rerender(<AnalyticsPage />)

    const updatedSelects = screen.getAllByLabelText('Filter stats by organization')
    updatedSelects.forEach(select => {
      const options = within(select).getAllByRole('option').map(o => o.textContent)
      expect(options).toEqual(['All Organizations', 'OrgA', 'OrgB'])
    })
    expect(updatedSelects[1].value).toBe('OrgB')
  })

  it('scopes Activity Trends to the selected organization when duplicate repository names exist', () => {
    mockUseApp.mockReturnValue({
      model: {
        repositories: [
          { full_name: 'OrgA/shared', name: 'shared' },
          { full_name: 'OrgB/shared', name: 'shared' },
        ],
        summary: {},
      },
      issuesData: {
        'OrgA/shared': [
          { id: 1, created_at: '2026-01-15T00:00:00Z', state: 'open' },
        ],
        'OrgB/shared': [
          { id: 2, created_at: '2026-03-10T00:00:00Z', state: 'open' },
        ],
      },
      pullsData: {},
      runAudit: vi.fn(),
      govLoading: false,
      runAdvanceAnalytics: vi.fn(),
      advanceAnalyticsLoading: false,
      advanceAnalyticsComplete: false,
      runFullAnalytics: vi.fn(),
      auditComplete: true,
      loading: false,
      runGovernanceAnalysis: vi.fn(),
      pat: '',
    })

    render(<AnalyticsPage />)

    const orgSelects = screen.getAllByLabelText('Filter stats by organization')
    fireEvent.change(orgSelects[0], { target: { value: 'OrgB' } })

    const repoSelects = screen.getAllByRole('combobox')
    const trendsRepoSelect = repoSelects.find(select =>
      within(select).queryByRole('option', { name: 'All' })
    )
    fireEvent.change(trendsRepoSelect, { target: { value: 'shared' } })

    const charts = screen.getAllByTestId('area-chart')
    const series = JSON.parse(charts[0].getAttribute('data-series'))
    expect(series.some(point => point.date === '2026-03')).toBe(true)
    expect(series.some(point => point.date === '2026-01')).toBe(false)
  })
})
