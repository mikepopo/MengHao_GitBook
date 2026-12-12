// The site title links to the actual homepage, so omit the redundant menu item.
export function withoutHomeMenu(links) {
  if (!Array.isArray(links)) return links
  return links.filter(link => {
    const name = String(link?.name || link?.title || '').trim()
    return !(name === '主页' && link?.href === '/' && !link?.subMenus?.length)
  })
}
