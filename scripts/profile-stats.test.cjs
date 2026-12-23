'use strict'

const test = require('node:test')
const assert = require('node:assert/strict')
const {inventory, countYear, render, plan, build, refreshMessage} = require('./profile-stats.cjs')

const user = 'Lenin-Miranda'
const profile = user + '/' + user
const hidden = 'example/hidden-repo'
const list = async () => [
  {repository_full_name: profile, visibility: 'public'},
  {repository_full_name: hidden, visibility: 'private'}
]
const commit = (sha, message = 'example', date = '2026-06-01') => ({
  sha, author: {login: user}, commit: {message, author: {date}}
})
const pr = (id, login = user) => ({
  id, user: {login}, pull_request: {merged_at: '2026-04-05T00:00:00Z'}
})
const search = items => ({items, total_count: items.length, incomplete_results: false})

async function get(path) {
  if (path.startsWith('search/issues?')) {
    assert.match(decodeURIComponent(path), /author:Lenin-Miranda merged:2026-01-01\.\.2026-12-23/)
    return search([pr(1), pr(2), pr(3, 'bot')])
  }
  if (path.includes('/commits?')) {
    if (path.includes(profile)) return [commit('public'), commit('automation', refreshMessage)]
    return [commit('public'), commit('private', 'hidden text'), commit('old', 'x', '2025-12-31')]
  }
  return path.includes(profile)
    ? {visibility: 'public', language: 'TypeScript'}
    : {visibility: 'private', language: 'unknown value'}
}

const stats = (year = 2026, count = 2) => ({
  year, publicRepos: 1, commits: count, prs: count,
  months: [count], languages: {TypeScript: count, JavaScript: 0, Python: 0, Other: 0, Unclassified: 0}
})

async function initialized() {
  const files = {'README.md': '# Intro\n\n## 2026 on GitHub\n<picture><img src="test.svg?v=1" alt="0 commits across public and private repositories, 1 public repositories and 0 merged pull requests."></picture>\n'}
  const read = async name => files[name]
  Object.assign(files, await plan(read, stats(), null, true))
  files['README.md'] += '\nFooter to preserve\n'
  return {files, read}
}

test('counts both visibility levels once and omits automatic refreshes and other authors', async () => {
  const s = await countYear(get, await inventory(list), '2026-12-23')
  assert.deepEqual([s.commits, s.publicRepos, s.prs, s.months[5]], [2, 1, 2, 2])
  assert.equal(s.languages.Other, 1)
  const {read} = await initialized()
  const changes = await build({list, get, read}, '2026-12-23', ['example'])
  assert.equal(Object.keys(changes).length, 5)
  assert.doesNotMatch(JSON.stringify(changes), /hidden-repo|hidden text|unknown value|example\//)
  assert.match(changes['README.md'], /Footer to preserve/)
})

test('handles an empty January and a single-language ring', () => {
  for (const variant of ['dark', 'mobile-dark', 'light', 'mobile-light']) {
    for (const n of [0, 1, 5000]) {
      const svg = render(stats(2027, n), variant)
      assert.doesNotMatch(svg, /NaN|Infinity|undefined/)
      assert.match(svg, /2027 on GitHub/)
    }
  }
})

test('identical stats require no commit and a lower total stops the write', async () => {
  const {read} = await initialized()
  assert.deepEqual(await plan(read, stats()), {})
  await assert.rejects(plan(read, stats(2026, 1)), /decreased/)
})

test('year rollover retains the previous year without extending the graph into future months', async () => {
  const {read, files} = await initialized()
  const changes = await plan(read, stats(2027, 0), stats(2026, 4))
  assert.match(changes['README.md'], /## 2027 on GitHub/)
  assert.match(changes['README.md'], /<summary>2026 on GitHub<\/summary>/)
  assert.match(changes['README.md'], /Footer to preserve/)
  assert.equal(Object.keys(changes).length, 9)
  Object.assign(files, changes)
  assert.deepEqual(await plan(read, stats(2027, 0)), {})
})

test('fails closed on missing private access, incomplete PRs or repeated pages', async () => {
  await assert.rejects(inventory(list, ['missing']), /access missing/)
  const repos = await inventory(list)
  const partial = async path => path.startsWith('search/') ? {...search([]), incomplete_results: true} : get(path)
  await assert.rejects(countYear(partial, repos, '2026-12-23'), /Incomplete/)
  const repeat = async path => path.includes('/commits?')
    ? Array.from({length: 100}, (_, i) => commit(String(i))) : get(path)
  await assert.rejects(countYear(repeat, repos, '2026-12-23'), /pagination/)
})

test('checks every page of pull requests and commits', async () => {
  const paged = async path => {
    const second = path.endsWith('&page=2')
    const ids = second ? [101] : Array.from({length: 100}, (_, i) => i + 1)
    if (path.startsWith('search/')) return {...search(ids.map(i => pr(i))), total_count: 101}
    if (path.includes(profile + '/commits?')) return ids.map(i => commit(String(i)))
    if (path.includes(hidden + '/commits?')) return []
    return get(path)
  }
  const result = await countYear(paged, await inventory(list), '2026-12-23')
  assert.deepEqual([result.commits, result.prs], [101, 101])
})
