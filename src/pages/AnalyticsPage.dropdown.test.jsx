import React from 'react'
import { describe, it, expect, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import AnalyticsPage from './AnalyticsPage'

const mockUseApp = vi.fn()

vi.mock('../context/AppContext', () => ({
  useApp: () => mockUseApp(),
}))

vi.mock('recharts', () => {
  const Mock = ({ children }) => <div>{children}</div>
  return {
    AreaChart: Mock,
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
  useAdvancedMetrics: () => ({
    merged: 0,
    open: 0,
    closed: 0,
    avgMergeHours: 0,
    acceptanceRate: 0,
  }),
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
    expect(selects.length).toBeGreaterThan(0)
    const options = Array.from(selects[0].querySelectorAll('option')).map(o => o.textContent)
    expect(options).toEqual(['All Organizations', 'AOSSIE-Org', 'Google'])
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
    const options = Array.from(selects[0].querySelectorAll('option')).map(o => o.textContent)
    expect(options).toEqual(['All Organizations', 'AOSSIE-Org', 'FOSSASIA'])
  })
})
