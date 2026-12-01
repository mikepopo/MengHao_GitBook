// Build a course sidebar without moving or changing the underlying posts.
export function buildCourseNavigation(posts = []) {
  const chapters = new Map()
  const ungrouped = []
  for (const post of posts) {
    const name = typeof post.chapter === 'string' ? post.chapter.trim() : ''
    if (!name) {
      ungrouped.push(post)
      continue
    }
    if (!chapters.has(name)) chapters.set(name, { name, page: null, items: [] })
    const chapter = chapters.get(name)
    // Only one heading can own the chapter; preserve duplicates as links.
    if (post.node_type === '章节' && !chapter.page) chapter.page = post
    else chapter.items.push(post)
  }
  return { chapters: [...chapters.values()], ungrouped }
}
