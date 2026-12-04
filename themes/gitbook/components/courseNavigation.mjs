// Build a course sidebar without moving or changing the underlying posts.
// Only real chapter pages create groups; an article with no matching chapter
// stays directly in the list, even if its old chapter field is still filled.
export function buildCourseNavigation(posts = []) {
  const chaptersByName = new Map()
  const chapterName = post => typeof post.chapter === 'string' ? post.chapter.trim() : ''

  for (const post of posts) {
    const name = chapterName(post)
    if (post.node_type === '章节' && name && !chaptersByName.has(name)) {
      chaptersByName.set(name, { name, page: post, items: [] })
    }
  }

  const chapters = []
  const ungrouped = []
  const entries = []
  for (const post of posts) {
    const chapter = chaptersByName.get(chapterName(post))
    if (chapter?.page === post) {
      chapters.push(chapter)
      entries.push({ type: 'chapter', chapter })
    } else if (chapter) {
      // Preserve duplicate chapter records as links rather than dropping them.
      chapter.items.push(post)
    } else {
      ungrouped.push(post)
      entries.push({ type: 'article', post })
    }
  }
  return { chapters, ungrouped, entries }
}
