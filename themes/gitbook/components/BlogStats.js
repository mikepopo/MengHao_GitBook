import { useEffect, useState } from 'react'
import { siteConfig } from '@/lib/config'
import CONFIG from '../config'
import { lastActivity, relativeActivity, runningDays } from './blogStats.mjs'

// Site data is shared with the navigation and follows the site's existing refresh policy.
export default function BlogStats({ blogArticleCount, allNavPages, latestPosts }) {
  const [now, setNow] = useState(null)
  const startDate = siteConfig('GITBOOK_SITE_START_DATE', '', CONFIG)
  const activity = lastActivity(allNavPages?.length ? allNavPages : latestPosts)
  const days = runningDays(startDate, now)

  useEffect(() => {
    const update = () => setNow(Date.now())
    update()
    const timer = setInterval(update, 60 * 1000)
    return () => clearInterval(timer)
  }, [])

  const items = [
    { label: '文章数目', icon: 'fa-file-alt', value: Number.isFinite(blogArticleCount) ? `${blogArticleCount} 篇` : '—' },
    { label: '运行天数', icon: 'fa-calendar-alt', value: days === null ? '—' : `${days} 天` },
    { label: '最后活动', icon: 'fa-history', value: relativeActivity(activity, now) }
  ]

  return (
    <section aria-label='博客信息' className='pl-3 pr-14 py-3 text-left md:pr-3'>
      <dl className='space-y-2'>
        {items.map(item => (
          <div key={item.label} className='flex items-center justify-between gap-3 text-sm'>
            <dt className='flex items-center text-gray-600 dark:text-gray-300'>
              <i aria-hidden='true' className={`fas ${item.icon} mr-2 w-4 text-center text-gray-500 dark:text-gray-400`} />
              {item.label}
            </dt>
            <dd className='rounded bg-green-100 px-2 py-0.5 font-medium tabular-nums text-green-800 dark:bg-green-900 dark:text-green-100'>{item.value}</dd>
          </div>
        ))}
        {[
          { label: '浏览量', icon: 'fa-eye', key: 'site_pv' },
          { label: '访问人数', icon: 'fa-users', key: 'site_uv' }
        ].map(item => (
          <div key={item.key} className='flex items-center justify-between gap-3 text-sm'>
            <dt className='flex items-center text-gray-600 dark:text-gray-300'>
              <i aria-hidden='true' className={`fas ${item.icon} mr-2 w-4 text-center text-gray-500 dark:text-gray-400`} />
              {item.label}
            </dt>
            <dd className='rounded bg-green-100 px-2 py-0.5 font-medium tabular-nums text-green-800 dark:bg-green-900 dark:text-green-100'>
              <span className={`busuanzi_value_${item.key}`}>—</span>
            </dd>
          </div>
        ))}
      </dl>
    </section>
  )
}
