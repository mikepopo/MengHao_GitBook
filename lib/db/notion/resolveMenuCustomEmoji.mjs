/** Resolve Notion's custom emoji references only for published menu entries. */
export async function resolveMenuCustomEmoji(pages, recordMap, fetchPage) {
  const emojis = recordMap?.custom_emoji || {}

  function imageUrl(entries, id) {
    const entry = entries?.[id]
    const url = entry?.value?.value?.url || entry?.value?.url || entry?.url
    return typeof url === 'string' && /^https?:\/\//i.test(url) ? url : ''
  }

  await Promise.all(pages.map(async page => {
    if (page?.status !== 'Published' || !['Menu', 'SubMenu'].includes(page?.type)) return
    const match = typeof page.pageIcon === 'string'
      ? page.pageIcon.match(/^notion:\/\/custom_emoji\/[^/]+\/([a-f\d-]+)(?:\?.*)?$/i)
      : null
    if (!match) return

    let url = imageUrl(emojis, match[1])
    if (!url && page.id && !page.icon) {
      try {
        const pageMap = await fetchPage(page.id, 'menu-custom-emoji', {
          cacheVersion: page.lastEditedDate
        })
        url = imageUrl(pageMap?.custom_emoji, match[1])
      } catch (error) {
        console.warn('[Menu custom emoji] Could not load image:', page.id, error?.message)
      }
    }
    // Never expose Notion's internal URI as menu text when resolution fails.
    page.pageIcon = url
  }))
}
