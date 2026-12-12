import busuanzi from '@/lib/plugins/busuanzi'
import { useRouter } from 'next/router'
import { useGlobal } from '@/lib/global'
import { useEffect } from 'react'

// The component can remount during theme changes; do not recount the same view.
let lastCountedPath = null

export default function Busuanzi() {
  const { theme } = useGlobal()
  const router = useRouter()

  useEffect(() => {
    const countPage = url => {
      if (url !== lastCountedPath) {
        lastCountedPath = url
        busuanzi.fetch()
      }
    }
    router.events.on('routeChangeComplete', countPage)
    countPage(router.asPath)
    return () => router.events.off('routeChangeComplete', countPage)
  }, [router.events])

  useEffect(() => {
    if (theme) busuanzi.replay()
  }, [theme])
  return null
}
