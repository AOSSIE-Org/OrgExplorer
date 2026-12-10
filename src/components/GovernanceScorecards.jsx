import React, { useMemo, useState } from 'react'
import { C } from './UI'
import { governanceScore } from '../services/governanceScore'
import { fetchGovernanceFiles } from '../services/github'

const PAGE_SIZE = 10

export default function GovernanceScorecards({ repos, issuesData, query, pat }) {
  const [page, setPage] = useState(1)
  const [audits, setAudits] = useState({})
  async function checkFiles(card) {
    const update = result => setAudits(current => ({ ...current, [card.name]: result }))
    update({ loading: true })
    try {
      update({ files: await fetchGovernanceFiles(card.repo, pat) })
    } catch {
      update({ error: 'File check unavailable. Try again later.' })
    }
  }
  const cards = useMemo(() => {
    const now = Date.now()
    return repos.map(repo => {
      const key = `${repo.orgLogin}/${repo.name}`
      return governanceScore(repo, issuesData?.[key], now, audits[key]?.files)
    })
      .sort((a, b) => (a.score ?? Infinity) - (b.score ?? Infinity) || a.name.localeCompare(b.name))
  }, [repos, issuesData, audits])
  const complete = cards.filter(card => card.coverage === 5)
  const average = complete.length ? Math.round(complete.reduce((sum, card) => sum + card.score, 0) / complete.length) : null
  const matches = cards.filter(card => card.name.toLowerCase().includes(query))
  const pages = Math.ceil(matches.length / PAGE_SIZE)
  const current = Math.min(page, pages)

  return (
    <section aria-label="Governance scorecards">
      <h2 style={{ fontSize: 20, fontWeight: 600 }}>Repository health and risk</h2>
      <p>{complete.length} of {cards.length} repositories have all five signals.
        {complete.length > 0 && ` Average governance score: ${average}/100. At risk: ${complete.filter(card => card.score < 50).length}.`}
      </p>
      <details style={{ margin: '12px 0' }}>
        <summary>How scores are calculated</summary>
        <p>The governance score averages the available signals with equal weight. Scores below 50 indicate risk.
          Partial scores show the available evidence. Only five-signal scores enter the summary.</p>
        <ul style={{ listStyle: 'disc', paddingLeft: 24 }}>
          <li>Bus factor of one, two, or three or more earns 0, 50, or 100 points.</li>
          <li>Governance files scores the percentage of checked files found. The license is checked initially.
            Connect a PAT to check README, CONTRIBUTING and SECURITY files in the root, docs and .github directories.</li>
          <li>Activity starts at 100 for a push today and falls evenly to zero after 180 days.</li>
          <li>Issue responsiveness is the percentage of sampled open issues updated in the past 90 days.</li>
          <li>PR resolution is the percentage of sampled pull requests closed, including merged PRs.</li>
        </ul>
        <p>Run the Governance audit to load issue and PR samples. An empty sample leaves that signal unavailable.</p>
      </details>
      {!matches.length && <p>{query ? 'No matching repositories.' : 'No repositories in this organization.'}</p>}
      {matches.slice((current - 1) * PAGE_SIZE, current * PAGE_SIZE).map(card => (
        <article key={card.name} style={{ ...C.card, marginTop: 12 }}>
          <div style={{ display: 'flex', gap: 14, alignItems: 'center' }}>
            <div style={{ borderRadius: '50%', padding: 4, flexShrink: 0,
              background: `conic-gradient(var(--accent) ${card.score ?? 0}%, var(--border) 0)` }}>
              <strong style={{ display: 'grid', placeItems: 'center', width: 60, height: 60,
                borderRadius: '50%', background: 'var(--surface)', fontSize: 14 }}>
                {card.score === null ? 'Unscored' : `${card.score}/100`}
              </strong>
            </div>
            <div style={{ minWidth: 0 }}>
              <h3 style={{ overflowWrap: 'anywhere', fontSize: 17, fontWeight: 600 }}>{card.name}</h3>
              <p>{card.coverage}/5 signals
                {card.coverage < 5 ? ' · Incomplete evidence' : card.score < 50 ? ' · At risk' : ' · Lower risk'}
              </p>
            </div>
          </div>
          <dl style={{ display: 'flex', flexWrap: 'wrap', gap: 20, margin: '12px 0' }}>
            {card.signals.map(signal => <div key={signal.label}>
              <dt style={C.label}>{signal.label}</dt>
              <dd>{signal.value === null ? 'Unavailable' : Math.round(signal.value)}</dd>
            </div>)}
          </dl>
          <p>{Object.entries(card.checks).map(([file, found]) =>
            `${file}: ${found === null ? 'unknown' : found ? 'found' : 'missing'}`).join(' · ')}</p>
          {pat && !audits[card.name]?.files && <button style={C.btn('ghost')} disabled={audits[card.name]?.loading}
            onClick={() => checkFiles(card)}>{audits[card.name]?.loading ? 'Checking files…' : 'Check community files'}</button>}
          {audits[card.name]?.error && <p role="status">{audits[card.name].error}</p>}
          {card.signals.filter(signal => signal.value !== null && signal.value < 50).map(signal =>
            <p key={signal.label}>{signal.advice}</p>)}
        </article>
      ))}
      {pages > 1 && <nav aria-label="Scorecard pages" style={{ display: 'flex', alignItems: 'center', gap: 12, marginTop: 16 }}>
        <button style={C.btn('ghost')} disabled={current === 1} onClick={() => setPage(current - 1)}>Previous</button>
        <span>Page {current} of {pages}</span>
        <button style={C.btn('ghost')} disabled={current === pages} onClick={() => setPage(current + 1)}>Next</button>
      </nav>}
    </section>
  )
}
