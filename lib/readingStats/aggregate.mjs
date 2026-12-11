import { countSource } from '../codeStats/counter.js'
import { LANGUAGES } from '../codeStats/languages.js'

const ALIASES = {
  python: 'python', py: 'python', c: 'c', 'c++': 'cpp', cpp: 'cpp', 'c#': 'csharp', csharp: 'csharp',
  sql: 'sql', javascript: 'javascript', js: 'javascript', typescript: 'typescript', ts: 'typescript',
  java: 'java', go: 'go', golang: 'go', rust: 'rust', kotlin: 'kotlin', swift: 'swift',
  bash: 'shell', shell: 'shell', 'shell script': 'shell', zsh: 'shell', r: 'r',
  css: 'css', scss: 'scss', less: 'scss', html: 'html'
}
const idKey = id => String(id || '').replace(/-/g, '').toLowerCase()
const valueOf = entry => entry?.value?.value || entry?.value || entry
const richText = value => Array.isArray(value) ? value.map(part => Array.isArray(part) ? String(part[0] || '') : String(part?.plain_text || '')).join('') : ''

/** Only count actual descendants of this article, not linked/child database pages. */
export function extractCodeBlocks(recordMap, pageId) {
  const records = new Map(Object.entries(recordMap?.block || {}).map(([id, entry]) => [idKey(id), valueOf(entry)]))
  const root = records.get(idKey(pageId))
  if (!root || root.alive === false) throw new Error('Article root unavailable')
  const blocks = []
  const visited = new Set()
  const walk = id => {
    const key = idKey(id)
    if (!key || visited.has(key)) return
    visited.add(key)
    const block = records.get(key)
    if (!block || block.alive === false) return
    // Child pages belong to their own article and must not be double counted.
    if (key !== idKey(pageId) && ['page', 'collection_view_page'].includes(block.type)) return
    if (block.type === 'code') {
      const lang = richText(block.properties?.language).trim().toLowerCase()
      blocks.push({ language: ALIASES[lang] || null, text: richText(block.properties?.title), createdTime: block.created_time ?? null })
    }
    for (const child of block.content || []) walk(child)
  }
  walk(pageId)
  return blocks
}

export function summarizeReadingArticles(articles, updatedAt = new Date().toISOString()) {
  const grouped = new Map()
  const byDay = {}
  let undatedLines = 0
  let totalCode = 0, recognizedBlocks = 0, unsupportedBlocks = 0, articlesWithCode = 0
  const recent = []
  for (const article of articles) {
    let articleCode = 0
    let hasCode = false
    for (const block of article.blocks) {
      if (!block.language || !LANGUAGES[block.language]) { unsupportedBlocks++; continue }
      const spec = LANGUAGES[block.language]
      const count = countSource(block.text, spec).code
      totalCode += count
      articleCode += count
      const stamp = block.createdTime == null ? NaN : new Date(block.createdTime).getTime()
      if (Number.isFinite(stamp)) {
        const day = new Date(stamp + 8 * 3600 * 1000).toISOString().slice(0, 10)
        byDay[day] = (byDay[day] || 0) + count
      } else { undatedLines += count }
      recognizedBlocks++
      hasCode = true
      const current = grouped.get(block.language) || { key: block.language, name: spec.name, color: spec.color, code: 0, blocks: 0 }
      current.code += count
      current.blocks++
      grouped.set(block.language, current)
    }
    if (hasCode) {
      articlesWithCode++
      recent.push({ title: article.title, href: article.href, updatedAt: article.updatedAt, code: articleCode })
    }
  }
  const languages = [...grouped.values()].sort((a, b) => b.code - a.code || a.name.localeCompare(b.name))
  recent.sort((a, b) => (Date.parse(b.updatedAt) || 0) - (Date.parse(a.updatedAt) || 0))
  return { totalCode, recognizedBlocks, unsupportedBlocks, articlesWithCode, languages, recent: recent.slice(0, 5), byDay, undatedLines, updatedAt }
}
