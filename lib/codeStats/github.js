import { countFile } from './counter.js'
import { detectLanguage, getLanguageMeta } from './languages.js'

export const CODE_STATS_REPO = process.env.CODE_STATS_REPO || 'mikepopo/Code'

const MAX_FILES = 3000
const MAX_FILE_BYTES = 1024 * 1024
const CONCURRENCY = 8
const REQUEST_TIMEOUT_MS = 15000

// 依赖、虚拟环境、构建产物、IDE 配置等目录不计入统计
const IGNORED_DIRS = new Set([
  '.git',
  '.github',
  '.idea',
  '.vscode',
  '.vs',
  'node_modules',
  'bower_components',
  'vendor',
  'third_party',
  'venv',
  '.venv',
  'env',
  '.env',
  '__pycache__',
  '.pytest_cache',
  '.mypy_cache',
  '.ipynb_checkpoints',
  'site-packages',
  'build',
  'dist',
  'out',
  'bin',
  'obj',
  'target',
  'debug',
  'release',
  'x64',
  'x86'
])

const IGNORED_FILE_PATTERNS = [/\.min\.(js|css)$/i, /\.pb\.(h|cc)$/i]

export function shouldIgnorePath(path) {
  const parts = path.split('/')
  const dirs = parts.slice(0, -1)
  if (
    dirs.some(
      dir => IGNORED_DIRS.has(dir.toLowerCase()) || /^cmake-build-/i.test(dir)
    )
  ) {
    return true
  }
  return IGNORED_FILE_PATTERNS.some(pattern =>
    pattern.test(parts[parts.length - 1])
  )
}

async function fetchWithTimeout(url, options = {}) {
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS)
  try {
    return await fetch(url, { ...options, signal: controller.signal })
  } finally {
    clearTimeout(timer)
  }
}

function apiHeaders() {
  const headers = {
    Accept: 'application/vnd.github+json',
    'User-Agent': 'mhblog-code-stats',
    'X-GitHub-Api-Version': '2022-11-28'
  }
  const token = process.env.CODE_STATS_GITHUB_TOKEN || process.env.GITHUB_TOKEN
  if (token) headers.Authorization = `Bearer ${token}`
  return headers
}

async function githubJson(path) {
  const response = await fetchWithTimeout(`https://api.github.com${path}`, {
    headers: apiHeaders()
  })
  if (!response.ok) {
    const remaining = response.headers.get('x-ratelimit-remaining')
    const hint = remaining === '0' ? '（GitHub API 访问次数已用完）' : ''
    throw new Error(`GitHub API ${response.status}: ${path}${hint}`)
  }
  return response.json()
}

async function mapLimit(items, limit, worker) {
  const results = new Array(items.length)
  let next = 0
  async function run() {
    while (next < items.length) {
      const index = next++
      results[index] = await worker(items[index], index)
    }
  }
  await Promise.all(Array.from({ length: Math.min(limit, items.length) }, run))
  return results
}

const ACTIVITY_WEEKS = 12
const MAX_COMMIT_PAGES = 10
const DAY_MS = 24 * 60 * 60 * 1000
const CHINA_OFFSET_MS = 8 * 60 * 60 * 1000

/** 汇总有效代码行：总计及按语言分类 */
export function summarize(files) {
  const languages = {}
  for (const file of files) {
    if (!languages[file.language]) {
      languages[file.language] = { ...getLanguageMeta(file.language), code: 0 }
    }
    languages[file.language].code += file.code
  }
  return {
    totals: {
      code: files.reduce((sum, file) => sum + file.code, 0),
      languages: Object.keys(languages).length
    },
    languages: Object.values(languages).sort((a, b) => b.code - a.code || a.name.localeCompare(b.name))
  }
}

/** 按周统计最近的提交次数（北京时间，周一为一周开始） */
export function buildWeeklyActivity(
  commitDates,
  now = new Date(),
  weeks = ACTIVITY_WEEKS
) {
  const local = new Date(now.getTime() + CHINA_OFFSET_MS)
  const todayStart = Date.UTC(
    local.getUTCFullYear(),
    local.getUTCMonth(),
    local.getUTCDate()
  )
  const weekday = (local.getUTCDay() + 6) % 7 // 周一 = 0
  const currentWeekStart = todayStart - weekday * DAY_MS
  const firstWeekStart = currentWeekStart - (weeks - 1) * 7 * DAY_MS

  const buckets = Array.from({ length: weeks }, (_, index) => {
    const start = new Date(firstWeekStart + index * 7 * DAY_MS)
    return {
      label: `${start.getUTCMonth() + 1}/${start.getUTCDate()}`,
      commits: 0
    }
  })
  for (const value of commitDates) {
    const time = new Date(value).getTime() + CHINA_OFFSET_MS
    if (!Number.isFinite(time)) continue
    const index = Math.floor((time - firstWeekStart) / (7 * DAY_MS))
    if (index >= 0 && index < weeks) buckets[index].commits++
  }
  return buckets
}

/** 当前自然年每日提交，按北京时间分组；每列从周日到周六。 */
export function buildAnnualActivity(commitDates, now = new Date(), complete = true) {
  const local = new Date(now.getTime() + CHINA_OFFSET_MS)
  const year = local.getUTCFullYear()
  const today = Date.UTC(year, local.getUTCMonth(), local.getUTCDate())
  const yearStart = Date.UTC(year, 0, 1)
  const yearEnd = Date.UTC(year + 1, 0, 1)
  const firstSunday = yearStart - new Date(yearStart).getUTCDay() * DAY_MS
  const weeksCount = Math.ceil((yearEnd - firstSunday) / (7 * DAY_MS))
  const counts = new Map()
  for (const value of commitDates) {
    const timestamp = new Date(value).getTime() + CHINA_OFFSET_MS
    if (!Number.isFinite(timestamp)) continue
    const date = new Date(timestamp).toISOString().slice(0, 10)
    counts.set(date, (counts.get(date) || 0) + 1)
  }
  const weeks = Array.from({ length: weeksCount }, (_, week) =>
    Array.from({ length: 7 }, (_, day) => {
      const timestamp = firstSunday + (week * 7 + day) * DAY_MS
      if (timestamp < yearStart || timestamp >= yearEnd) return null
      const date = new Date(timestamp).toISOString().slice(0, 10)
      const count = counts.get(date) || 0
      return { date, commits: timestamp > today || (!complete && !count) ? null : count,
        future: timestamp > today }
    })
  )
  const past = weeks.flat().filter(day => day && !day.future)
  return {
    year,
    weeks,
    total: past.reduce((sum, day) => sum + (day.commits || 0), 0),
    activeDays: past.filter(day => day.commits > 0).length,
    complete
  }
}

async function fetchCommitHistory(repo, branch) {
  const commits = []
  let complete = false
  for (let page = 1; page <= MAX_COMMIT_PAGES; page++) {
    const list = await githubJson(
      `/repos/${repo}/commits?sha=${encodeURIComponent(branch)}&per_page=100&page=${page}`
    )
    commits.push(...list)
    if (list.length < 100) {
      complete = true
      break
    }
  }
  return { commits, complete }
}

/** 拉取 GitHub 仓库并统计有效代码行数 */
export async function fetchCodeStats(repo = CODE_STATS_REPO, now = new Date()) {
  const repoInfo = await githubJson(`/repos/${repo}`)
  if (repoInfo.private) throw new Error('出于安全考虑，代码统计只支持公开仓库')
  const branch = repoInfo.default_branch
  const history = await fetchCommitHistory(repo, branch)
  const latest = history.commits[0]
  if (!latest) throw new Error('仓库还没有提交记录')
  const tree = await githubJson(
    `/repos/${repo}/git/trees/${latest.commit.tree.sha}?recursive=1`
  )

  const warnings = []
  if (tree.truncated)
    warnings.push(
      '仓库文件过多，GitHub 只返回了部分文件列表，统计结果可能偏少。'
    )

  const candidates = []
  for (const entry of tree.tree || []) {
    if (entry.type !== 'blob' || entry.mode === '120000') continue
    if (shouldIgnorePath(entry.path)) continue
    const language = detectLanguage(entry.path)
    if (!language || entry.size > MAX_FILE_BYTES) continue
    candidates.push({ path: entry.path, language })
  }
  if (candidates.length > MAX_FILES) {
    warnings.push(`代码文件超过 ${MAX_FILES} 个，只统计了前 ${MAX_FILES} 个。`)
    candidates.length = MAX_FILES
  }

  const sha = latest.sha
  const encodePath = path => path.split('/').map(encodeURIComponent).join('/')
  let failed = 0
  const counted = await mapLimit(candidates, CONCURRENCY, async file => {
    const rawUrl = `https://raw.githubusercontent.com/${repo}/${sha}/${encodePath(file.path)}`
    try {
      const response = await fetchWithTimeout(rawUrl, {
        headers: { 'User-Agent': 'mhblog-code-stats' }
      })
      if (!response.ok) throw new Error(String(response.status))
      const buffer = Buffer.from(await response.arrayBuffer())
      if (buffer.includes(0)) return null // 二进制文件
      const { code } = countFile(buffer.toString('utf8'), file.language)
      return {
        ...file,
        code,
        url: `https://github.com/${repo}/blob/${encodeURIComponent(branch)}/${encodePath(file.path)}`
      }
    } catch (error) {
      failed++
      return null
    }
  })

  if (failed > 0) {
    // 部分文件读取失败时不发布可能偏少的数据，保留上一次成功的页面
    throw new Error(`${failed} 个文件读取失败`)
  }

  const commitDate = c => c.commit?.committer?.date || c.commit?.author?.date
  return {
    repo,
    repoUrl: repoInfo.html_url,
    branch,
    commitSha: sha,
    commitUrl: `https://github.com/${repo}/commit/${sha}`,
    lastCommitAt: commitDate(latest) || null,
    generatedAt: now.toISOString(),
    warnings,
    ...summarize(counted.filter(Boolean)),
    commits: {
      total: history.commits.length,
      totalIsExact: history.complete,
      weekly: buildWeeklyActivity(history.commits.map(commitDate), now),
      annual: buildAnnualActivity(history.commits.map(commitDate), now, history.complete),
      recent: history.commits.slice(0, 5).map(c => ({
        sha: c.sha.slice(0, 7),
        message: String(c.commit?.message || '')
          .split('\n')[0]
          .slice(0, 120),
        date: commitDate(c) || null,
        url: c.html_url
      }))
    }
  }
}
