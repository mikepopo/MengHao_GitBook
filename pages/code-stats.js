import Head from 'next/head'
import Link from 'next/link'
import { useEffect } from 'react'
import { scheduleFixThemeDOM } from '@/themes/theme'
import CodeStats from '@/themes/gitbook/components/CodeStats'

export default function CodeStatsPage() {
  useEffect(() => {
    const timers = [0, 300, 1200, 3000].map(delay =>
      setTimeout(() => scheduleFixThemeDOM(0), delay)
    )
    return () => timers.forEach(clearTimeout)
  }, [])
  return (
    <>
      <Head>
        <title>代码统计 | MengHao GitBook</title>
        <meta name='description' content='Code 仓库有效代码、语言分布与提交活跃度' />
      </Head>
      <div className='pt-6'>
        <Link href='/skill' className='text-sm text-gray-500 hover:text-green-600 dark:text-gray-400'>← 返回学习知识库</Link>
        <CodeStats />
      </div>
    </>
  )
}

export async function getStaticProps({ locale }) {
  const { fetchGlobalAllData } = await import('@/lib/db/SiteDataApi')
  let siteProps = {}
  try {
    siteProps = await fetchGlobalAllData({ from: 'code-stats', locale })
    delete siteProps.allPages
  } catch (error) {
    console.error('[code-stats] site data', error)
  }
  return { props: siteProps, revalidate: 600 }
}
