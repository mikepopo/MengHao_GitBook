import { useEffect, useState } from 'react'
import { siteConfig } from '@/lib/config'
import CONFIG from '../config'
import { lastActivity, relativeActivity, runningDays } from './blogStats.mjs'

// Site data is shared with the navigation and follows the site's existing refresh policy.
export default function BlogStats({ postCount, allNavPages, latestPosts }) {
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
    { label: '文章数目', icon: 'fa-file-alt', value: Number.isFinite(postCount) ? `${postCount} 篇` : '—' },
    { label: '运行天数', icon: 'fa-calendar-alt', value: days === null ? '—' : `${days} 天` },
    { label: '最后活动', icon: 'fa-history', value: relativeActivity(activity, now) }
  ]

  return (
    <section aria-label='博客信息' className='mx-3 mb-3 rounded-lg border border-gray-200 bg-gray-50 px-4 py-3 dark:border-gray-700 dark:bg-gray-900'>
      <h2 className='mb-2 text-sm font-semibold text-gray-700 dark:text-gray-200'>博客信息</h2>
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
      </dl>
    </section>
  )
}
