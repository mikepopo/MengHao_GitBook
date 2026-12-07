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

function emptyCounts() {
  return { files: 0, total: 0, code: 0, comment: 0, blank: 0 }
}

function addCounts(target, counts) {
  target.files += 1
  target.total += counts.total
  target.code += counts.code
  target.comment += counts.comment
  target.blank += counts.blank
}

/** 把逐文件统计汇总为总计、语言、文件夹三个维度 */
export function summarize(files) {
  const totals = emptyCounts()
  const languages = {}
  const folders = {}

  for (const file of files) {
    addCounts(totals, file)
    if (!languages[file.language]) {
      languages[file.language] = {
        ...getLanguageMeta(file.language),
        ...emptyCounts()
      }
    }
    addCounts(languages[file.language], file)

    const folder = file.path.includes('/') ? file.path.split('/')[0] : ''
    if (!folders[folder]) {
      folders[folder] = {
        name: folder,
        ...emptyCounts(),
        languages: {},
        files: []
      }
    }
    const group = folders[folder]
    group.files.push(file)
    group.total += file.total
    group.code += file.code
    group.comment += file.comment
    group.blank += file.blank
    group.languages[file.language] =
      (group.languages[file.language] || 0) + file.code
  }

  const byCode = (a, b) =>
    b.code - a.code || String(a.name).localeCompare(String(b.name))
  return {
    totals,
    languages: Object.values(languages).sort(byCode),
    folders: Object.values(folders)
      .map(folder => ({
        ...folder,
        fileCount: folder.files.length,
        files: folder.files.sort((a, b) => a.path.localeCompare(b.path)),
        languages: Object.entries(folder.languages)
          .map(([key, code]) => ({ ...getLanguageMeta(key), code }))
          .sort((a, b) => b.code - a.code)
      }))
      // 根目录文件放在最后
      .sort((a, b) => (a.name === '') - (b.name === '') || byCode(a, b))
  }
}

/** 拉取 GitHub 仓库并统计有效代码行数 */
export async function fetchCodeStats(repo = CODE_STATS_REPO) {
  const repoInfo = await githubJson(`/repos/${repo}`)
  if (repoInfo.private) throw new Error('出于安全考虑，代码统计只支持公开仓库')
  const branch = repoInfo.default_branch
  const commit = await githubJson(
    `/repos/${repo}/commits/${encodeURIComponent(branch)}`
  )
  const tree = await githubJson(
    `/repos/${repo}/git/trees/${commit.commit.tree.sha}?recursive=1`
  )

  const warnings = []
  if (tree.truncated)
    warnings.push(
      '仓库文件过多，GitHub 只返回了部分文件列表，统计结果可能偏少。'
    )

  const skipped = {
    ignored: 0,
    unsupported: 0,
    tooLarge: 0,
    binary: 0,
    failed: 0
  }
  const candidates = []
  for (const entry of tree.tree || []) {
    if (entry.type !== 'blob') continue
    if (entry.mode === '120000') continue // 符号链接
    if (shouldIgnorePath(entry.path)) {
      skipped.ignored++
      continue
    }
    const language = detectLanguage(entry.path)
    if (!language) {
      skipped.unsupported++
      continue
    }
    if (entry.size > MAX_FILE_BYTES) {
      skipped.tooLarge++
      continue
    }
    candidates.push({ path: entry.path, size: entry.size, language })
  }
  if (candidates.length > MAX_FILES) {
    warnings.push(`代码文件超过 ${MAX_FILES} 个，只统计了前 ${MAX_FILES} 个。`)
    candidates.length = MAX_FILES
  }

  const sha = commit.sha
  const encodePath = path => path.split('/').map(encodeURIComponent).join('/')
  const counted = await mapLimit(candidates, CONCURRENCY, async file => {
    const rawUrl = `https://raw.githubusercontent.com/${repo}/${sha}/${encodePath(file.path)}`
    try {
      const response = await fetchWithTimeout(rawUrl, {
        headers: { 'User-Agent': 'mhblog-code-stats' }
      })
      if (!response.ok) throw new Error(String(response.status))
      const buffer = Buffer.from(await response.arrayBuffer())
      if (buffer.includes(0)) {
        skipped.binary++
        return null
      }
      const counts = countFile(buffer.toString('utf8'), file.language)
      return {
        ...file,
        ...counts,
        url: `https://github.com/${repo}/blob/${encodeURIComponent(branch)}/${encodePath(file.path)}`
      }
    } catch (error) {
      skipped.failed++
      return null
    }
  })

  if (skipped.failed > 0) {
    // 部分文件读取失败时不发布可能偏少的数据，保留上一次成功的页面
    throw new Error(`${skipped.failed} 个文件读取失败`)
  }

  const files = counted.filter(Boolean)
  return {
    repo,
    repoUrl: repoInfo.html_url,
    branch,
    commitSha: sha,
    commitUrl: `https://github.com/${repo}/commit/${sha}`,
    commitDate:
      commit.commit?.committer?.date || commit.commit?.author?.date || null,
    generatedAt: new Date().toISOString(),
    skipped,
    warnings,
    ...summarize(files)
  }
}
