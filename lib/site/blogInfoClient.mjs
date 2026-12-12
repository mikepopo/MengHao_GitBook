// One request and one latest successful snapshot are shared by both footers.
export function createBlogInfoClient(request = (...args) => globalThis.fetch(...args), clock = () => Date.now()) {
  let current = null
  let inflight = null
  let lastStarted = -Infinity
  const listeners = new Set()

  return {
    getSnapshot: () => current,
    subscribe(listener) {
      listeners.add(listener)
      return () => listeners.delete(listener)
    },
    refresh() {
      if (inflight) return inflight
      // Duplicate footers and rapid remounts must not start duplicate requests.
      if (clock() - lastStarted < 1000) return Promise.resolve(current)
      lastStarted = clock()
      inflight = Promise.resolve().then(async () => {
        const response = await request('/api/blog-info', { cache: 'no-store' })
        if (!response.ok) throw new Error(`HTTP ${response.status}`)
        const value = await response.json()
        if (!Number.isFinite(value?.articleCount) || value.articleCount < 0 ||
            !(value.lastActivity === null || Number.isFinite(value.lastActivity))) {
          throw new Error('Invalid blog information')
        }
        current = { articleCount: value.articleCount, lastActivity: value.lastActivity }
        listeners.forEach(listener => listener(current))
        return current
      }).catch(() => current).finally(() => { inflight = null })
      return inflight
    }
  }
}

export const blogInfoClient = createBlogInfoClient()
