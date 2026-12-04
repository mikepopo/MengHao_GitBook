// Explicit card icons are optional. If an image fails, try the page icon and
// finally a short title; never show internal Notion URIs as visible text.
export function getCourseCardIcons(course = {}) {
  const candidates = []
  for (const raw of [course.icon, course.pageIcon]) {
    if (typeof raw !== 'string') continue
    const value = raw.trim()
    if (!value || /^notion:\/\//i.test(value) || candidates.some(item => item.value === value)) continue
    const kind = /^(?:https?:\/\/|data:image\/)/i.test(value)
      ? 'image'
      : /(?:^|\s)fa(?:s|r|b|l|d|t|-solid|-regular|-brands)?(?:\s|$)/i.test(value)
        ? 'font'
        : 'text'
    candidates.push({ kind, value })
  }
  candidates.push({ kind: 'text', value: String(course.title || '').slice(0, 2) || '📘' })
  return candidates
}
