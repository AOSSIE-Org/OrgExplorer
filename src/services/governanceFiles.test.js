import { afterEach, expect, it, vi } from 'vitest'
import { fetchGovernanceFiles } from './github'

afterEach(() => vi.unstubAllGlobals())
const repo = { orgLogin: 'sample', name: 'tools' }
const file = name => ({ name, type: 'file' })

it('checks conventional directories and ignores similarly named directories', async () => {
  const root = [file('readme.rst'), file('SECURITY.md.example'), file('SECURITY.test.js'),
    { name: '.github', type: 'dir' }, { name: 'SECURITY', type: 'dir' }]
  const fetch = vi.fn()
    .mockResolvedValueOnce(Response.json(root))
    .mockResolvedValueOnce(Response.json([file('CONTRIBUTING.md')]))
  vi.stubGlobal('fetch', fetch)
  expect(await fetchGovernanceFiles(repo, 'test')).toEqual({ README: true, CONTRIBUTING: true, SECURITY: false })
  expect(fetch.mock.calls.map(([url]) => new URL(url).pathname)).toEqual([
    '/repos/sample/tools/contents', '/repos/sample/tools/contents/.github',
  ])
})

it('leaves missing files unknown when a directory hits the GitHub listing cap', async () => {
  const entries = [file('SECURITY.md'), ...Array.from({ length: 999 }, (_, i) => file(String(i)))]
  vi.stubGlobal('fetch', vi.fn().mockResolvedValue(Response.json(entries)))
  expect(await fetchGovernanceFiles(repo, 'test')).toEqual({ README: null, CONTRIBUTING: null, SECURITY: true })
})
