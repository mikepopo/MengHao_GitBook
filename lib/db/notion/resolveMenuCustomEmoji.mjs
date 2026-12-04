/** Resolve Notion custom emoji for menus, course headings, and content pages. */
async function resolveCustomEmoji(pages, recordMap, fetchPage, isMenu) {
  const emojis = recordMap?.custom_emoji || {}
  const requests = new Map()

  function imageUrl(entries, id) {
    const entry = entries?.[id]
    const url = entry?.value?.value?.url || entry?.value?.url || entry?.url
    return typeof url === 'string' && /^https?:\/\//i.test(url) ? url : ''
  }

  await Promise.all(pages.map(async page => {
    if (isMenu && (page?.status !== 'Published' || !['Menu', 'SubMenu'].includes(page?.type))) return
    const match = typeof page.pageIcon === 'string'
      ? page.pageIcon.match(/^notion:\/\/custom_emoji\/[^/]+\/([a-f\d-]+)(?:\?.*)?$/i)
      : null
    if (!match) return

    let url = imageUrl(emojis, match[1])
    if (!url && page.id && (!isMenu || !page.icon)) {
      // A custom emoji may be used on many pages. Resolve it once per pass,
      // instead of issuing an extra Notion request for every occurrence.
      const emojiKey = match[0].split('?')[0]
      if (!requests.has(emojiKey)) {
        requests.set(emojiKey, (async () => {
          try {
            const pageMap = await fetchPage(page.id, 'custom-emoji', {
              cacheVersion: page.lastEditedDate
            })
            return imageUrl(pageMap?.custom_emoji, match[1])
          } catch (error) {
            console.warn('[Custom emoji] Could not load image:', page.id, error?.message)
            return ''
          }
        })())
      }
      url = await requests.get(emojiKey)
    }
    // Never expose Notion's internal URI when resolution fails.
    page.pageIcon = url
  }))
}

export function resolveMenuCustomEmoji(pages, recordMap, fetchPage) {
  return resolveCustomEmoji(pages, recordMap, fetchPage, true)
}

export function resolveCourseHeadingEmoji(coursePages, recordMap, fetchPage) {
  return resolveCustomEmoji(coursePages, recordMap, fetchPage, false)
}

/** Resolve published and directly accessible page icons before building site data. */
export function resolveContentPageCustomEmoji(pages, recordMap, fetchPage) {
  const contentPages = pages.filter(page =>
    ['Page', 'Post'].includes(page?.type) &&
    ['Published', 'Invisible'].includes(page?.status)
  )
  return resolveCustomEmoji(contentPages, recordMap, fetchPage, false)
}
