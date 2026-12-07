import { fetchCodeStats } from '@/lib/codeStats/github'

// 独立于课程页加载：GitHub 暂时不可用时不影响课程内容。
export default async function handler(req, res) {
  if (req.method !== 'GET') {
    res.setHeader('Allow', 'GET')
    return res.status(405).end()
  }
  try {
    const stats = await fetchCodeStats()
    res.setHeader('Cache-Control', 'public, s-maxage=600, stale-while-revalidate=600')
    return res.status(200).json(stats)
  } catch (error) {
    console.error('[code-stats]', error)
    res.setHeader('Cache-Control', 'no-store')
    return res.status(503).json({ error: 'Statistics temporarily unavailable' })
  }
}
