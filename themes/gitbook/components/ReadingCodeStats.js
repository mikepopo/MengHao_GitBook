import Link from 'next/link'
import { useCallback, useEffect, useState } from 'react'

const REFRESH_MS = 10 * 60 * 1000
const fmt = n => Number(n || 0).toLocaleString('zh-CN')
function chinaTime(value) {
  const t = new Date(value).getTime()
  if (!Number.isFinite(t)) return '—'
  const d = new Date(t + 8 * 3600 * 1000)
  const pad = v => String(v).padStart(2, '0')
  return `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())} ${pad(d.getUTCHours())}:${pad(d.getUTCMinutes())}`
}
function Card({ title, icon, children }) {
  return <section className='rounded-2xl border border-gray-200 bg-white p-5 dark:border-gray-700 dark:bg-gray-800'>
    <h2 className='mb-4 flex items-center gap-2 text-base font-semibold text-gray-900 dark:text-gray-100'><i className={`${icon} text-green-600`} aria-hidden='true' />{title}</h2>
    {children}
  </section>
}
function Stat({ icon, label, value }) {
  return <div className='rounded-2xl border border-gray-200 bg-white p-4 dark:border-gray-700 dark:bg-gray-800'>
    <div className='flex items-center gap-2 text-sm text-gray-500 dark:text-gray-400'><i className={icon} aria-hidden='true' />{label}</div>
    <div className='mt-2 text-2xl font-bold text-gray-900 dark:text-gray-100'>{fmt(value)}</div>
  </div>
}
export default function ReadingCodeStats() {
  const [stats, setStats] = useState(null)
  const [error, setError] = useState(false)
  const load = useCallback(async () => {
    try {
      const response = await fetch('/api/reading-code-stats')
      if (!response.ok) throw new Error('Statistics unavailable')
      const data = await response.json()
      setStats(data)
      setError(false)
    } catch { setError(true) }
  }, [])
  useEffect(() => {
    load()
    const timer = setInterval(load, REFRESH_MS)
    return () => clearInterval(timer)
  }, [load])
  return <div className='w-full py-8'>
    <Link href='/code' className='text-sm text-gray-500 hover:text-green-600 dark:text-gray-400'>← 返回 Reading Code</Link>
    <div className='mt-6 rounded-2xl bg-gradient-to-r from-green-700 via-teal-600 to-sky-700 p-6 text-white md:p-8'>
      <div className='flex items-center gap-2 text-sm font-medium text-white/90'><i className='fas fa-chart-line' aria-hidden='true' />阅读代码统计</div>
      <div className='mt-4 text-5xl font-bold tracking-tight'>{stats ? fmt(stats.totalCode) : '—'}</div>
      <div className='mt-1 text-base text-white/90'>行有效代码</div>
      <div className='mt-5 text-sm text-white/80'>来源：Reading Code 栏目中的 Notion 文章 · {stats ? `同步于 ${chinaTime(stats.updatedAt)}（北京时间）` : '正在同步'}</div>
    </div>
    {error && <div role='alert' className='mt-4 rounded-lg border border-amber-300 bg-amber-50 p-4 text-sm text-amber-900 dark:border-amber-800 dark:bg-amber-950 dark:text-amber-200'>暂时无法同步统计数据{stats ? '，当前显示上次成功结果' : ''}。 <button type='button' onClick={load} className='font-semibold underline'>重试</button></div>}
    {!stats && !error && <p role='status' className='py-10 text-center text-gray-500'>正在加载阅读代码统计…</p>}
    {stats && <>
      <div className='mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3'>
        <Stat icon='fas fa-layer-group' label='编程语言' value={stats.languages.length} />
        <Stat icon='fas fa-code' label='已识别代码块' value={stats.recognizedBlocks} />
        <Stat icon='fas fa-book-open' label='包含代码的文章' value={stats.articlesWithCode} />
      </div>
      <div className='mt-4 space-y-4'>
        <Card title='语言分布' icon='fas fa-chart-pie'>
          {stats.languages.length ? <div className='space-y-4'>
            {stats.languages.map(lang => {
              const share = stats.totalCode ? lang.code / stats.totalCode * 100 : 0
              return <div key={lang.key}>
                <div className='mb-2 flex flex-wrap items-center justify-between gap-x-3 gap-y-1 text-sm'>
                  <span className='font-medium text-gray-800 dark:text-gray-100'>{lang.name}</span>
                  <span className='text-gray-500 dark:text-gray-400'>{fmt(lang.code)} 行 · {share.toFixed(1)}% · {fmt(lang.blocks)} 个代码块</span>
                </div>
                <div className='h-2.5 overflow-hidden rounded-full bg-gray-100 dark:bg-gray-700' role='img' aria-label={`${lang.name} ${fmt(lang.code)} 行，占 ${share.toFixed(1)}%`}><div className='h-full rounded-full bg-green-600' style={{width: `${share}%`}} /></div>
              </div>
            })}
          </div> : <p className='text-sm leading-6 text-gray-500 dark:text-gray-400'>暂时没有可识别的代码块。在该栏目发布包含代码块的文章后，这里会自动显示。</p>}
        </Card>
        <Card title='最近更新的含代码文章' icon='fas fa-history'>
          {stats.recent.length ? <div className='divide-y divide-gray-100 dark:divide-gray-700'>
            {stats.recent.map(article => <div key={article.href} className='flex flex-wrap items-center justify-between gap-x-4 gap-y-1 py-3 first:pt-0 last:pb-0'>
              <div className='min-w-0'><Link href={article.href || '/code'} className='break-words font-medium text-gray-800 hover:text-green-600 dark:text-gray-100'>{article.title || '未命名文章'}</Link><div className='mt-1 text-xs text-gray-500 dark:text-gray-400'>文章更新：{chinaTime(article.updatedAt)}</div></div>
              <span className='text-sm text-gray-500 dark:text-gray-400'>{fmt(article.code)} 行有效代码</span>
            </div>)}
          </div> : <p className='text-sm leading-6 text-gray-500 dark:text-gray-400'>暂无包含已识别代码块的文章。</p>}
        </Card>
      </div>
      {stats.unsupportedBlocks > 0 && <p className='mt-4 rounded-lg bg-amber-50 p-3 text-sm text-amber-900 dark:bg-amber-950 dark:text-amber-200'>有 {fmt(stats.unsupportedBlocks)} 个代码块的语言暂不支持或未指定，未计入有效代码行。</p>}
      <p className='mt-5 text-sm leading-6 text-gray-500 dark:text-gray-400'>仅统计“阅读代码”栏目中已发布、未加密文章的 Notion 代码块；有效代码不含空行、注释和 Python 文档字符串。数据会定期同步，文章更新时间不代表阅读时间。</p>
    </>}
  </div>
}
