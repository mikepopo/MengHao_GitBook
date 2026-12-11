import { fetchGlobalAllData, getPostBlocks } from '@/lib/db/SiteDataApi'
import { adapterNotionBlockMap } from '@/lib/utils/notion.util'
import { getPublicPostBlockMap } from '@/lib/utils/publicPost'
import { extractCodeBlocks, summarizeReadingArticles } from '@/lib/readingStats/aggregate.mjs'
import pLimit from 'p-limit'

export default async function handler(req, res) {
  if (req.method !== 'GET') {
    res.setHeader('Allow', 'GET')
    return res.status(405).end()
  }
  try {
    const data = await fetchGlobalAllData({ from: 'reading-code-stats', requireAvailableData: true })
    const pages = (data.allPages || []).filter(page =>
      page.course === '阅读代码' && page.type === 'Post' && page.status === 'Published' &&
      page.node_type === '文章' && page.slug !== 'code/1' && !page.password && page.id
    )
    const limit = pLimit(4)
    const articles = await Promise.all(pages.map(page => limit(async () => {
      const raw = await getPostBlocks(page.id, 'reading-code-stats', { cacheVersion: page.lastEditedDate })
      if (!raw) throw new Error('Article temporarily unavailable')
      const adapted = adapterNotionBlockMap(raw)
      const publicMap = getPublicPostBlockMap(page, adapted, data.allPages || [])
      return { title: page.title, href: page.href, updatedAt: page.lastEditedDate, blocks: extractCodeBlocks(publicMap, page.id) }
    })))
    const stats = summarizeReadingArticles(articles)
    res.setHeader('Cache-Control', 'public, s-maxage=600, stale-while-revalidate=600')
    return res.status(200).json(stats)
  } catch (error) {
    console.error('[reading-code-stats]', error)
    res.setHeader('Cache-Control', 'no-store')
    return res.status(503).json({ error: 'Statistics temporarily unavailable' })
  }
}
