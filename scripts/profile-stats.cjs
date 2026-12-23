'use strict'

// Read-only data collection. Inject list(offset, limit) and get(GitHub REST path).
// Only aggregate counts leave this module. Never publish API responses.
const login = 'Lenin-Miranda'
const profile = login + '/' + login
const refreshMessage = 'chore(stats): refresh profile charts [skip ci]'
const variants = ['dark', 'light', 'mobile-dark', 'mobile-light']
const DAY = 86400000
const iso = t => new Date(t).toISOString().slice(0, 10)
const format = n => n.toLocaleString('en-US')
const sum = xs => xs.reduce((total, x) => total + x, 0)

function check(condition, message) {
  if (!condition) throw new Error(message)
}

async function inventory(list, requiredOwners = []) {
  const repos = new Map()
  for (let offset = 0; ; offset += 100) {
    const page = await list(offset, 100)
    check(Array.isArray(page), 'Missing repository page')
    for (const r of page) {
      const name = r.repository_full_name
      check(/^[\w.-]+\/[\w.-]+$/.test(name) && !repos.has(name), 'Invalid or repeated repository')
      repos.set(name, r.visibility)
    }
    if (page.length < 100) break
  }
  check(repos.get(profile) === 'public' && [...repos.values()].includes('private'), 'Check repository access')
  for (const owner of requiredOwners) {
    check([...repos].some(([name, v]) => v === 'private' && name.startsWith(owner + '/')),
      'Required private repository access missing')
  }
  return repos
}

// Use merge date, not the date a PR was opened. Split busy ranges before
// hitting the search API limit. Check authorship even for assisted PRs.
async function mergedPRs(get, start, end) {
  const ids = new Set()
  async function collect(lo, hi) {
    const q = 'is:pr is:merged author:' + login + ' merged:' + iso(lo) + '..' + iso(hi) + ' sort:created-desc'
    const seen = new Set()
    let total
    for (let page = 1; ; page++) {
      const r = await get('search/issues?q=' + encodeURIComponent(q) + '&per_page=100&page=' + page)
      check(r && r.incomplete_results === false && Number.isInteger(r.total_count) &&
        Array.isArray(r.items), 'Incomplete pull request search')
      if (page === 1) total = r.total_count
      check(r.total_count === total, 'Pull request results changed during pagination')
      if (total > 1000) {
        const mid = lo + Math.floor((hi - lo) / (2 * DAY)) * DAY
        check(mid < hi, 'Search limit on a single day')
        await collect(lo, mid)
        await collect(mid + DAY, hi)
        return
      }
      for (const pr of r.items) {
        const merged = pr.pull_request?.merged_at
        check(pr.id && pr.user?.login && merged && iso(merged) >= iso(lo) && iso(merged) <= iso(hi),
          'Invalid merge data')
        seen.add(pr.id)
        if (pr.user.login === login) ids.add(pr.id)
      }
      if (page * 100 >= total) break
    }
    check(seen.size === total, 'Incomplete pull request pages')
  }
  await collect(Date.parse(start), Date.parse(end))
  return ids.size
}

async function countYear(get, repos, end) {
  const year = Number(end.slice(0, 4))
  const start = year + '-01-01'
  const months = Array(Number(end.slice(5, 7))).fill(0)
  const languages = { TypeScript: 0, JavaScript: 0, Python: 0, Other: 0, Unclassified: 0 }
  const hashes = new Set()
  let publicRepos = 0

  for (const name of [...repos.keys()].sort()) {
    const visibility = repos.get(name)
    if (visibility === 'public' && name.startsWith(login + '/')) publicRepos++
    const seen = new Set()
    let bucket
    const url = 'repos/' + name + '/commits?author=' + login + '&since=' + start +
      'T00%3A00%3A00Z&until=' + end + 'T23%3A59%3A59Z&per_page=100'
    for (let page = 1; ; page++) {
      const batch = await get(url + '&page=' + page)
      check(Array.isArray(batch) && batch.length <= 100, 'Incomplete commit data')
      for (const row of batch) {
        check(row.author?.login === login && row.sha && row.commit?.author?.date,
          'Missing author or commit date')
        check(!seen.has(row.sha), 'Commit pages changed during pagination')
        seen.add(row.sha)
        if (name === profile && row.commit.message?.split('\n')[0] === refreshMessage) continue
        const date = iso(row.commit.author.date)
        if (date < start || date > end || hashes.has(row.sha)) continue
        if (!bucket) {
          const info = await get('repos/' + name)
          check(info?.visibility === visibility && Object.hasOwn(info, 'language'), 'Missing repository metadata')
          const lang = info.language || 'Unclassified'
          bucket = Object.hasOwn(languages, lang) ? lang : 'Other'
        }
        hashes.add(row.sha)
        months[Number(date.slice(5, 7)) - 1]++
        languages[bucket]++
      }
      if (batch.length < 100) break
      check(page < 1000, 'Commit pagination limit')
    }
  }
  const prs = await mergedPRs(get, start, end)
  const commits = hashes.size
  check(sum(months) === commits && sum(Object.values(languages)) === commits, 'Inconsistent totals')
  return {year, commits, publicRepos, prs, months, languages}
}

function description(s) {
  const total = format(s.commits) + ' commits across public and private repositories, ' +
    format(s.publicRepos) + ' public repositories and ' + format(s.prs) + ' merged pull requests.'
  if (!s.commits) return total
  return total + ' Commits by primary repository language include ' +
    format(s.languages.TypeScript) + ' in TypeScript, ' + format(s.languages.JavaScript) +
    ' in JavaScript and ' + format(s.languages.Python) + ' in Python.'
}

const dark = {
  bg: '#10161e', border: '#303944', line: '#2a3542', grid: '#2f3b49',
  fg: '#f0f6fc', muted: '#abbacb', axis: '#a2b1c3', icons: ['#60b2ff', '#45d6ad', '#bb9aff'],
  colors: ['#5faaff', '#f7d768', '#4be2c1', '#bd99ff', '#6b788c']
}
const light = {
  bg: '#ffffff', border: '#d8e0e8', line: '#dce3ed', grid: '#d5e0eb',
  fg: '#152132', muted: '#485b71', axis: '#576b81', icons: ['#0865c9', '#087c63', '#7847c7'],
  colors: ['#2075eb', '#e4ac17', '#00a78b', '#9268d8', '#8594a9']
}

const icons = [
  '<path d="M1 12h5m12 0h5"/><circle cx="12" cy="12" r="5.6"/>',
  '<path d="M4 19V5a2.5 2.5 0 0 1 2.5-2.5H20v14H6.5a2.5 2.5 0 0 0 0 5H20v-5M8.6 6.2h6.8"/>',
  '<circle cx="6" cy="4" r="2.6"/><circle cx="6" cy="20" r="2.6"/><circle cx="19" cy="13" r="2.6"/><path d="M6 6.6v10.8M6 6.6C6 10 10 13 16.4 13"/>'
]

// The same aggregate input drives both charts and all four variants.
function render(s, variant) {
  const mobile = variant.startsWith('mobile-')
  const night = variant.endsWith('dark')
  const c = night ? dark : light
  const [w, h] = mobile ? [420, 532] : [908, 322]
  const parts = []
  const add = v => parts.push(v)
  const rounded = x => Number(x.toFixed(2))
  const text = (x, y, size, value, fill = c.fg, weight = 400, anchor = 'start') =>
    add(`<text x="${x}" y="${y}" font-size="${size}" font-weight="${weight}" fill="${fill}" text-anchor="${anchor}">${value}</text>`)
  const line = (x, y, x2, y2, stroke = c.line, extra = '') =>
    add(`<path d="M${x} ${y} L${x2} ${y2}" stroke="${stroke}" fill="none"${extra}/>`)
  const dot = (x, y, r, fill, extra = '') =>
    add(`<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}"${extra}/>`)
  const icon = (x, y, i, scale) =>
    add(`<g transform="translate(${x} ${y}) scale(${scale})" fill="none" stroke="${c.icons[i]}" stroke-linecap="round" stroke-linejoin="round" stroke-width="2.1">${icons[i]}</g>`)

  add(`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" role="img" aria-labelledby="title desc">
<title id="title">Lenin Miranda · ${s.year} on GitHub</title>
<desc id="desc">${description(s)}</desc>
<defs>
  <linearGradient id="stroke"><stop stop-color="${c.colors[0]}"/><stop offset="1" stop-color="${c.colors[2]}"/></linearGradient>
  <linearGradient id="area" x1="0%" x2="0%" y1="0%" y2="100%"><stop stop-color="${c.colors[2]}" stop-opacity="${night ? '.24' : '.18'}"/><stop offset="1" stop-color="${c.colors[0]}" stop-opacity=".025"/></linearGradient>
</defs>
<rect x="0.75" y="0.75" width="${w - 1.5}" height="${h - 1.5}" rx="16" fill="${c.bg}" stroke="${c.border}" stroke-width="1.5"/>
<g font-family="Inter, -apple-system, BlinkMacSystemFont, 'Segoe UI', Arial, sans-serif">`)

  const labels = mobile ? ['Total commits', 'Public repos', 'Merged PRs']
    : ['Total commits', 'Public repositories', 'Merged pull requests']
  const totals = [s.commits, s.publicRepos, s.prs]
  totals.forEach((n, i) => {
    const value = format(n)
    if (mobile) {
      const center = 70 + i * 140
      const width = value.length * 18 + 30 - (value.includes(',') ? 10 : 0)
      icon(center - width / 2, 29, i, 0.9)
      text(center - width / 2 + 30, 51, value.length >= 5 ? 30 : 32, value, c.fg, 700)
      text(center, 76, 14.6, labels[i], c.muted, 500, 'middle')
    } else {
      const x = [30, 315, 605][i]
      add(`<rect x="${x}" y="24" width="48" height="48" rx="13" fill="${c.icons[i]}" fill-opacity="${night ? '.12' : '.085'}"/>`)
      icon(x + 11, 35, i, 1.08)
      text(x + 63, 48, 34, value, c.fg, 700)
      text(x + 64, 71, 16, labels[i], c.muted, 500)
    }
  })
  for (const x of mobile ? [140, 280] : [284, 575]) line(x, 23, x, 73)
  if (mobile) {
    line(18, 98, w - 18, 98)
    line(18, 312, w - 18, 312)
  } else {
    line(25, 96, w - 25, 96)
    line(469, 118, 469, h - 22)
  }

  // Only completed months and the current month have points.
  const [left, right, top, bottom] = mobile ? [65, 389, 158, 269] : [68, 437, 154, 272]
  text(mobile ? 22 : 27, mobile ? 132 : 130, 18, 'Cumulative commits', c.fg, 600)
  const step = Math.max(1, s.commits * 1.025 / 4)
  const unit = 10 ** Math.floor(Math.log10(step))
  const tick = Math.ceil(Math.ceil(step / unit * 2) * unit / 2)
  const X = i => rounded(left + i * (right - left) / 11)
  const Y = value => rounded(bottom - value / (tick * 4) * (bottom - top))
  for (let i = 0; i <= 4; i++) {
    const y = Y(i * tick)
    line(left, y, right, y, c.grid, i ? ' stroke-dasharray="3 5"' : '')
    text(left - 10, y + 4.5, 13.5, format(i * tick), c.axis, 400, 'end')
  }
  let running = 0
  const points = s.months.map((v, i) => [X(i), Y(running += v)])
  const [endX, endY] = points.at(-1)
  if (points.length > 1) {
    const path = 'M' + points.map(([x, y]) => x + ' ' + y).join(' L')
    add(`<path d="${path} L${endX} ${bottom} L${left} ${bottom} Z" fill="url(#area)"/>`)
    add(`<path d="${path}" stroke="url(#stroke)" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" fill="none"/>`)
  }
  points.slice(0, -1).forEach(([x, y], i) =>
    dot(x, y, 3.5, c.colors[i < 6 ? 0 : 2], ` stroke="${c.bg}" stroke-width="1.2"`))
  dot(endX, endY, 9, c.colors[2], ' opacity=".15"')
  dot(endX, endY, 4.6, c.colors[2], ` stroke="${c.bg}" stroke-width="1.8"`)
  for (const [label, i] of [['Jan', 0], ['Mar', 2], ['May', 4], ['Jul', 6], ['Sep', 8], ['Dec', 11]]) {
    text(X(i), bottom + 25, 13.5, label, c.axis, 400, 'middle')
  }

  const [ox, oy] = mobile ? [0, 214] : [473, 0]
  const cx = mobile ? 96 : 572
  const cy = oy + 222
  text(mobile ? 22 : 494, oy + 130, 18, 'Commits by repository language', c.fg, 600)
  const groups = Object.entries(s.languages)
  let angle = -Math.PI / 2
  const polar = t => rounded(cx + Math.cos(t) * 66) + ' ' + rounded(cy + Math.sin(t) * 66)
  const ring = color => dot(cx, cy, 66, 'none', ` stroke="${color}" stroke-width="17"`)
  if (!s.commits) ring(c.grid)
  groups.forEach(([label, count], i) => {
    const color = c.colors[i]
    if (count && count === s.commits) ring(color)
    else if (count) {
      const span = 2 * Math.PI * count / s.commits
      const gap = Math.min(.011, span / 8)
      const start = angle + gap
      const end = angle + span - gap
      add(`<path d="M${polar(start)} A66 66 0 ${end - start > Math.PI ? 1 : 0} 1 ${polar(end)}" fill="none" stroke="${color}" stroke-width="17"/>`)
      angle += span
    }
    const y = rounded(oy + 168 + i * 29.2)
    dot(ox + 201, y - 5, 5, color)
    text(ox + 216, y, 15.5, label, c.muted, 500)
    text(w - 28, y, 16, format(count), c.fg, 600, 'end')
  })
  const [main, value] = groups.reduce((a, b) => a[1] >= b[1] ? a : b)
  text(cx, cy + 2, 30, s.commits ? Math.round(100 * value / s.commits) + '%' : '0', c.fg, 700, 'middle')
  text(cx, cy + 23, 13.5, s.commits ? main : 'Commits', c.muted, 500, 'middle')
  add('</g>\n</svg>\n')
  return parts.join('\n')
}

const startMarker = '<!-- profile-stats:start -->'
const endMarker = '<!-- profile-stats:end -->'
const asset = (year, v) => `assets/github-${year}-${v}.svg`
const number = n => Number(n.replaceAll(',', ''))

function picture(s, version) {
  const url = v => `https://raw.githubusercontent.com/${profile}/main/${asset(s.year, v)}?v=${version}`
  return `<picture>
  <source media="(max-width: 860px) and (prefers-color-scheme: dark)" srcset="${url('mobile-dark')}">
  <source media="(max-width: 860px)" srcset="${url('mobile-light')}">
  <source media="(prefers-color-scheme: dark)" srcset="${url('dark')}">
  <img width="100%" src="${url('light')}" alt="${description(s)}">
</picture>`
}

// Preserve the rest of the profile, even if it has changed since deployment.
async function plan(read, current, previous, initial = false) {
  const source = await read('README.md')
  const last = initial ? '## 2026 on GitHub' : startMarker
  const pos = source.indexOf(last)
  check(pos >= 0 && pos === source.lastIndexOf(last), 'Expected one activity section')
  const end = initial ? source.trimEnd().length : source.indexOf(endMarker) + endMarker.length
  check(end > pos && (initial ? source.trimEnd().endsWith('</picture>') :
    source.indexOf(endMarker) > pos && source.indexOf(endMarker) === source.lastIndexOf(endMarker)), 'Missing end of activity section')
  const block = source.slice(pos, end)
  const old = block.match(/## (\d{4}) on GitHub[\s\S]*?alt="([\d,]+) commits across public and private repositories, [\d,]+ public repositories and ([\d,]+) merged pull requests\./)
  check(old && Number(old[1]) === (previous || current).year, 'Unexpected year or activity markup')
  const prior = previous || current
  check(prior.commits >= number(old[2]) && prior.prs >= number(old[3]),
    'Totals decreased. Check access and data before publishing')
  const token = block.match(/\.svg\?v=(\d+)"/)
  check(token, 'Missing asset version')
  const files = {}
  for (const s of [previous, current].filter(Boolean)) {
    for (const v of variants) {
      const path = asset(s.year, v)
      const svg = render(s, v)
      if (s.year !== Number(old[1]) || await read(path) !== svg) files[path] = svg
    }
  }
  const version = Number(token[1]) + (Object.keys(files).length ? 1 : 0)
  const archived = block.match(/<details>\n<summary>\d{4} on GitHub<\/summary>[\s\S]*?<\/details>/)
  // On January 1, finalize December and keep the last full year one click away.
  const history = previous
    ? `<details>\n<summary>${previous.year} on GitHub</summary>\n\n${picture(previous, version)}\n\n</details>`
    : archived?.[0]
  const next = [startMarker, `## ${current.year} on GitHub`, picture(current, version), history, endMarker]
    .filter(Boolean).join('\n\n')
  if (next !== block) files['README.md'] = source.slice(0, pos) + next + source.slice(end)
  return files
}

async function build({list, get, read}, end, requiredOwners = []) {
  check(/^\d{4}-\d\d-\d\d$/.test(end) && iso(end) === end, 'Use YYYY-MM-DD')
  const source = await read('README.md')
  const heading = source.split(startMarker)[1]?.match(/## (\d{4}) on GitHub/)
  check(heading, 'Activity section not found')
  const repos = await inventory(list, requiredOwners)
  const current = await countYear(get, repos, end)
  const oldYear = Number(heading[1])
  check(current.year === oldYear || current.year === oldYear + 1, 'Check year transition')
  const previous = current.year === oldYear ? null : await countYear(get, repos, oldYear + '-12-31')
  return plan(read, current, previous)
}

// Bind the three read-only operations of the GitHub connection. The caller
// supplies the current profile commit, so every file comes from one snapshot.
async function connected({listRepositories, fetch, fetchFile}, ref, end, requiredOwners = []) {
  check(/^[a-f0-9]{40}$/.test(ref), 'Expected an immutable profile commit')
  const files = new Map()
  const read = async path => {
    if (!files.has(path)) {
      const result = await fetchFile({repository_full_name: profile, ref, path})
      const text = result.structuredContent?.content
      check(typeof text === 'string', 'Profile read failed')
      files.set(path, text)
    }
    return files.get(path)
  }
  const list = async (offset, limit) => {
    const result = await listRepositories({page_offset: offset, page_size: limit})
    return result.structuredContent?.repositories
  }
  const get = async path => {
    check(/^(repos\/[\w.-]+\/[\w.-]+(\/commits\?[^/]+)?|search\/issues\?[^/]+)$/.test(path),
      'Unexpected read endpoint')
    await new Promise(resolve => setTimeout(resolve, 300))
    const result = await fetch({url: 'https://api.github.com/' + path})
    const content = result.structuredContent?.content
    if (content) return JSON.parse(content)
    const error = result.structuredContent?.error || result.content?.[0]?.text || ''
    if (path.includes('/commits?') && /409/.test(error) && /Git Repository is empty/i.test(error)) return []
    throw new Error('GitHub data unavailable. Check access and rate limits')
  }
  return build({list, get, read}, end, requiredOwners)
}

module.exports = {connected, build, countYear, inventory, plan, render, refreshMessage}
