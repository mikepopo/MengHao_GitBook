const DAY = 24 * 60 * 60 * 1000

// A date-only value is interpreted as midnight Beijing time.
export function parseSiteStart(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return null
  const timestamp = Date.parse(`${value}T00:00:00+08:00`)
  if (!Number.isFinite(timestamp)) return null
  const beijingDate = new Date(timestamp + 8 * 60 * 60 * 1000).toISOString().slice(0, 10)
  return beijingDate === value ? timestamp : null
}

export function runningDays(value, now) {
  const start = parseSiteStart(value)
  if (start === null || !Number.isFinite(now) || now < start) return null
  return Math.floor((now - start) / DAY)
}

export function lastActivity(posts) {
  let latest = null
  for (const post of posts || []) {
    const value = post?.lastEditedDate || post?.publishDate
    if (!value) continue
    const timestamp = new Date(value).getTime()
    if (Number.isFinite(timestamp) && (latest === null || timestamp > latest)) latest = timestamp
  }
  return latest
}

export function relativeActivity(timestamp, now) {
  if (!Number.isFinite(timestamp) || !Number.isFinite(now)) return '—'
  const elapsed = Math.max(0, now - timestamp)
  if (elapsed < 60 * 1000) return '刚刚'
  if (elapsed < 60 * 60 * 1000) return `${Math.floor(elapsed / (60 * 1000))} 分钟前`
  if (elapsed < DAY) return `${Math.floor(elapsed / (60 * 60 * 1000))} 小时前`
  if (elapsed < 30 * DAY) return `${Math.floor(elapsed / DAY)} 天前`
  if (elapsed < 365 * DAY) return `${Math.floor(elapsed / (30 * DAY))} 个月前`
  return `${Math.floor(elapsed / (365 * DAY))} 年前`
}
