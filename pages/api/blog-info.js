import BLOG from '@/blog.config'
import { fetchGlobalAllData } from '@/lib/db/SiteDataApi'
import { lastActivity } from '@/themes/gitbook/components/blogStats.mjs'

// Return only the shared, public counters—not the Notion page data itself.
export default async function handler(req, res) {
  if (req.method !== 'GET') {
    res.setHeader('Allow', 'GET')
    return res.status(405).end()
  }
  try {
    const data = await fetchGlobalAllData({
      from: 'blog-info', locale: BLOG.LANG, requireAvailableData: true
    })
    if (!Number.isFinite(data.blogArticleCount)) throw new Error('Article count unavailable')
    const posts = data.allNavPages?.length ? data.allNavPages : data.latestPosts
    res.setHeader('Cache-Control', 'public, s-maxage=30')
    return res.status(200).json({
      articleCount: data.blogArticleCount,
      lastActivity: lastActivity(posts)
    })
  } catch (error) {
    console.error('[blog-info] unavailable', error)
    res.setHeader('Cache-Control', 'no-store')
    return res.status(503).json({ error: 'Blog information temporarily unavailable' })
  }
}
