/** 顶部导航中的“代码统计”入口 */
export const CODE_STATS_NAV_LINK = {
  id: 'code-stats',
  name: '代码统计',
  href: '/code-stats',
  pageIcon: '📊',
  show: true
}

const pointsToCodeStats = link =>
  link?.href === CODE_STATS_NAV_LINK.href ||
  (Array.isArray(link?.subMenus) && link.subMenus.some(pointsToCodeStats))

/** 追加入口；如果 Notion 菜单里已经配置了同一链接则不重复添加 */
export function withCodeStatsLink(links) {
  const list = Array.isArray(links) ? links.filter(Boolean) : []
  return list.some(pointsToCodeStats) ? list : [...list, CODE_STATS_NAV_LINK]
}
