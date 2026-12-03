import { describe, it, expect } from 'vitest'
import { getTopRepositories } from './analytics'

describe('getTopRepositories score', () => {
  it('counts stars only once even though watchers_count repeats them', () => {
    const [repo] = getTopRepositories([
      { name: 'a', stargazers_count: 100, watchers_count: 100, forks_count: 10, pushed_at: null },
    ])

    expect(repo.score).toBe(120)
  })
})
