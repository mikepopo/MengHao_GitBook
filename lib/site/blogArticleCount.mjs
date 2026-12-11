// Blog information counts published article nodes, not chapter or course nodes.
export function countBlogArticles(pages) {
  if (!Array.isArray(pages)) return null
  return pages.filter(page => page?.type === 'Post' &&
    page.status === 'Published' && page.node_type === '文章').length
}
