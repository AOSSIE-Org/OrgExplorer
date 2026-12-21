import React, { useMemo, useState } from 'react'
import { FiGitPullRequest, FiExternalLink, FiRefreshCw, FiSearch, FiGitMerge } from 'react-icons/fi'
import { useApp } from '../context/AppContext'
import { C, PageTitle, StatCard, Badge, LoadMore, Spinner } from '../components/UI'

const PAGE_SIZE = 25

function formatDate(value) {
  if (!value) return 'Unknown'
  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? 'Unknown' : date.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })
}

export default function PullRequestsPage() {
  const {
    model, pullsData, runAdvanceAnalytics,
    advanceAnalyticsLoading, advanceAnalyticsComplete,
  } = useApp()
  const [repoFilter, setRepoFilter] = useState('All Repositories')
  const [search, setSearch] = useState('')
  const [groupByContributor, setGroupByContributor] = useState(false)
  const [shown, setShown] = useState(PAGE_SIZE)

  const hasPullsData = Object.keys(pullsData || {}).length > 0

  const allPullRequests = useMemo(() => Object.entries(pullsData || {}).flatMap(([repo, pulls]) =>
    (pulls || []).map(pr => ({ ...pr, repositoryFullName: repo }))
  ), [pullsData])

  const openPullRequests = useMemo(() => allPullRequests.filter(pr => pr.state === 'open'), [allPullRequests])
  const repositories = useMemo(() => [
    'All Repositories',
    ...Object.keys(pullsData || {}).sort((a, b) => a.localeCompare(b)),
  ], [pullsData])

  const filtered = useMemo(() => {
    const query = search.trim().toLowerCase()
    return openPullRequests
      .filter(pr => repoFilter === 'All Repositories' || pr.repositoryFullName === repoFilter)
      .filter(pr => !query || [pr.title, pr.user?.login, pr.repositoryFullName, `#${pr.number}`]
        .some(value => String(value || '').toLowerCase().includes(query)))
      .sort((a, b) => new Date(b.updated_at || b.created_at) - new Date(a.updated_at || a.created_at))
  }, [openPullRequests, repoFilter, search])

  const visible = filtered.slice(0, shown)
  const contributorCount = new Set(openPullRequests.map(pr => pr.user?.login).filter(Boolean)).size
  const draftCount = openPullRequests.filter(pr => pr.draft).length

  const grouped = useMemo(() => {
    if (!groupByContributor) return []
    const groups = new Map()
    visible.forEach(pr => {
      const login = pr.user?.login || 'Unknown contributor'
      if (!groups.has(login)) groups.set(login, [])
      groups.get(login).push(pr)
    })
    return [...groups.entries()].sort((a, b) => a[0].localeCompare(b[0]))
  }, [visible, groupByContributor])

  const renderPullRequest = pr => (
    <div key={`${pr.repositoryFullName}#${pr.number}`} style={{ padding: '14px 16px', borderBottom: '1px solid var(--border)', display: 'flex', alignItems: 'flex-start', gap: 12 }}>
      <FiGitPullRequest size={17} color="var(--green)" style={{ marginTop: 3, flexShrink: 0 }} />
      <div style={{ minWidth: 0, flex: 1 }}>
        <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 8 }}>
          <a href={pr.html_url} target="_blank" rel="noreferrer" style={{ color: 'var(--text)', fontSize: 14, fontWeight: 600, textDecoration: 'none' }}>
            {pr.title || 'Untitled pull request'} <span style={{ color: 'var(--text2)', fontWeight: 400 }}>#{pr.number}</span>
          </a>
          {pr.draft && <Badge text="Draft" variant="unknown" />}
        </div>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '5px 12px', marginTop: 6, fontSize: 12, color: 'var(--text2)' }}>
          <span>{pr.repositoryFullName}</span>
          <span>by <strong style={{ color: 'var(--text2)', fontWeight: 600 }}>{pr.user?.login || 'Unknown'}</strong></span>
          <span>opened {formatDate(pr.created_at)}</span>
          {pr.base?.ref && pr.head?.ref && <span>{pr.head.ref} → {pr.base.ref}</span>}
        </div>
      </div>
      <a href={pr.html_url} target="_blank" rel="noreferrer" aria-label={`Open pull request ${pr.number}`} style={{ color: 'var(--text2)', padding: 4 }}>
        <FiExternalLink size={15} />
      </a>
    </div>
  )

  if (!model) return null

  return (
    <div style={{ padding: '32px 24px', maxWidth: 1100, margin: '0 auto' }} className="fade-up">
      <PageTitle
        title="Pull Requests"
        subtitle="Open pull requests across the repositories in your analyzed organizations."
        right={<span style={{ fontSize: 28, fontWeight: 700, color: 'var(--accent)' }}>{filtered.length}<span style={{ fontSize: 14, color: 'var(--text2)', fontWeight: 400 }}> open</span></span>}
      />

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: 14, marginBottom: 22 }}>
        <StatCard label="Open pull requests" value={openPullRequests.length} accent="var(--green)" />
        <StatCard label="Draft pull requests" value={draftCount} />
        <StatCard label="Contributors" value={contributorCount} />
        <StatCard label="Repositories" value={new Set(openPullRequests.map(pr => pr.repositoryFullName)).size} />
      </div>

      {!hasPullsData ? (
        <div style={{ ...C.card, textAlign: 'center', padding: '48px 24px' }}>
          <FiGitPullRequest size={32} color="var(--text2)" style={{ marginBottom: 12 }} />
          <h2 style={{ fontSize: 17, fontWeight: 600, marginBottom: 8 }}>Pull request data hasn't been loaded yet</h2>
          <p style={{ color: 'var(--text2)', fontSize: 13, maxWidth: 520, margin: '0 auto 18px' }}>
            Fetch pull requests for the repositories in your current analysis. This uses the same advanced-analysis data already used by the Analytics page.
          </p>
          <button onClick={runAdvanceAnalytics} disabled={advanceAnalyticsLoading} style={{ ...C.btn('primary'), display: 'inline-flex', alignItems: 'center', gap: 8, opacity: advanceAnalyticsLoading ? .7 : 1 }}>
            {advanceAnalyticsLoading ? <><Spinner size={14} /> Fetching pull requests...</> : <><FiRefreshCw size={14} /> Load pull requests</>}
          </button>
        </div>
      ) : (
        <>
          {!advanceAnalyticsComplete && (
            <div style={{ ...C.card, display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 16, marginBottom: 18, flexWrap: 'wrap' }}>
              <div style={{ fontSize: 13, color: 'var(--text2)' }}>Showing the pull request data currently available. Connect a GitHub PAT and refresh for broader repository coverage.</div>
              <button onClick={runAdvanceAnalytics} disabled={advanceAnalyticsLoading} style={{ ...C.btn('ghost'), display: 'inline-flex', alignItems: 'center', gap: 7 }}>
                {advanceAnalyticsLoading ? <Spinner size={13} /> : <FiRefreshCw size={13} />}
                {advanceAnalyticsLoading ? 'Refreshing...' : 'Refresh data'}
              </button>
            </div>
          )}

          <div style={{ ...C.card, marginBottom: 18 }}>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, alignItems: 'center' }}>
              <div style={{ position: 'relative', flex: '1 1 220px' }}>
                <FiSearch size={14} style={{ position: 'absolute', left: 11, top: 11, color: 'var(--text2)' }} />
                <input value={search} onChange={event => { setSearch(event.target.value); setShown(PAGE_SIZE) }} placeholder="Search title, contributor, repo or PR number..." style={{ ...C.input, width: '100%', paddingLeft: 32 }} />
              </div>
              <select aria-label="Filter by repository" value={repoFilter} onChange={event => { setRepoFilter(event.target.value); setShown(PAGE_SIZE) }} style={C.select}>
                {repositories.map(repo => <option key={repo}>{repo}</option>)}
              </select>
              <button onClick={() => setGroupByContributor(value => !value)} style={{ ...C.btn(groupByContributor ? 'primary' : 'ghost'), whiteSpace: 'nowrap' }}>
                {groupByContributor ? 'Grouped by contributor' : 'Group by contributor'}
              </button>
            </div>
          </div>

          {filtered.length === 0 ? (
            <div style={{ ...C.card, textAlign: 'center', padding: 42 }}>
              <FiGitMerge size={28} color="var(--text2)" style={{ marginBottom: 10 }} />
              <div style={{ fontWeight: 600, marginBottom: 5 }}>No open pull requests found</div>
              <div style={{ fontSize: 13, color: 'var(--text2)' }}>Try another repository or search term, or check back after new pull requests are opened.</div>
            </div>
          ) : groupByContributor ? (
            <div style={{ display: 'grid', gap: 14 }}>
              {grouped.map(([login, prs]) => (
                <section key={login} style={{ ...C.card, padding: 0, overflow: 'hidden' }}>
                  <div style={{ padding: '12px 16px', background: 'var(--surface2)', borderBottom: '1px solid var(--border)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <strong style={{ fontSize: 13 }}>{login}</strong>
                    <span style={{ ...C.pill(), background: 'var(--bg)' }}>{prs.length} open</span>
                  </div>
                  {prs.map(renderPullRequest)}
                </section>
              ))}
            </div>
          ) : (
            <div style={{ ...C.card, padding: 0, overflow: 'hidden' }}>
              {visible.map(renderPullRequest)}
            </div>
          )}
          <LoadMore shown={visible.length} total={filtered.length} onLoad={() => setShown(value => value + PAGE_SIZE)} />
        </>
      )}
    </div>
  )
}
