const DAY = 86_400_000

// The audit uses GitHub's issues endpoint, which also returns pull requests.
export function governanceScore(repo, items, now = Date.now(), files = {}) {
  const factor = repo.busFactor?.factor
  const age = (now - Date.parse(repo.pushed_at)) / DAY
  const openIssues = items?.filter(item => !item.pull_request && item.state === 'open')
  const pulls = items?.filter(item => item.pull_request)
  const checks = { License: repo.license === undefined ? null : Boolean(repo.license), ...files }
  const knownChecks = Object.values(checks).filter(value => typeof value === 'boolean')
  let responsive = null
  if (openIssues?.length && openIssues.every(issue => Number.isFinite(Date.parse(issue.updated_at)))) {
    const recent = openIssues.filter(issue => now - Date.parse(issue.updated_at) < 90 * DAY)
    responsive = 100 * recent.length / openIssues.length
  }

  const signals = [
    { label: 'Bus factor', value: factor > 0 ? Math.min(100, (factor - 1) * 50) : null,
      advice: 'Share review and release duties with more contributors.' },
    { label: 'Governance files', value: knownChecks.length ? 100 * knownChecks.filter(Boolean).length / knownChecks.length : null,
      advice: 'Review the missing community files listed on this scorecard.' },
    { label: 'Activity freshness', value: Number.isFinite(age) ? Math.min(100, Math.max(0, 100 * (1 - age / 180))) : null,
      advice: 'Review the maintenance status and document the next planned update.' },
    { label: 'Issue responsiveness', value: responsive,
      advice: 'Triage open issues that have gone 90 days without an update.' },
    { label: 'PR resolution', value: pulls?.length ? 100 * pulls.filter(pr => pr.state === 'closed').length / pulls.length : null,
      advice: 'Review outstanding pull requests and close or merge resolved work.' },
  ]
  const measured = signals.filter(signal => signal.value !== null)
  const score = measured.length
    ? Math.round(measured.reduce((sum, signal) => sum + signal.value, 0) / measured.length)
    : null
  return { name: `${repo.orgLogin}/${repo.name}`, repo, checks, signals, coverage: measured.length, score }
}
