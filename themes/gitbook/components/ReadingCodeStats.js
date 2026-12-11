import Link from 'next/link'
import { useCallback, useEffect, useState } from 'react'
import { scheduleFixThemeDOM } from '@/themes/theme'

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
// Code-block creation date is not a reading event or a per-day edit history.
function ReadingHeatmap({ byDay, updatedAt, undatedLines }) {
  const today = new Date(new Date(updatedAt).getTime() + 8 * 3600 * 1000).toISOString().slice(0, 10)
  const currentYear = Number(today.slice(0, 4))
  const years = [...new Set([currentYear, ...Object.keys(byDay || {}).map(date => Number(date.slice(0, 4))).filter(y => y >= 1970 && y <= currentYear)])].sort((a, b) => b - a)
  const [chosenYear, setChosenYear] = useState(null)
  const year = years.includes(chosenYear) ? chosenYear : currentYear
  const dayMs = 86400000
  const start = Date.UTC(year, 0, 1), end = Date.UTC(year + 1, 0, 1)
  const firstSunday = start - new Date(start).getUTCDay() * dayMs
  const n = Math.ceil((end - firstSunday) / (7 * dayMs))
  const weeks = Array.from({ length: n }, (_, col) => Array.from({ length: 7 }, (_, row) => {
    const t = firstSunday + (col * 7 + row) * dayMs
    if (t < start || t >= end) return null
    const date = new Date(t).toISOString().slice(0, 10)
    const future = date > today
    return { date, future, lines: future ? 0 : Number(byDay?.[date] || 0) }
  }))
  const days = weeks.flat().filter(day => day && !day.future)
  const total = days.reduce((sum, day) => sum + day.lines, 0)
  const active = days.filter(day => day.lines > 0).length
  const months = []
  weeks.forEach((week, col) => week.forEach(day => {
    if (day && day.date.endsWith('-01')) months.push({ col: col + 1, label: `${Number(day.date.slice(5, 7))}月` })
  }))
  const colors = ['#ebedf0', '#9be9a8', '#40c463', '#30a14e', '#216e39']
  const level = n => n === 0 ? 0 : n < 10 ? 1 : n < 50 ? 2 : n < 100 ? 3 : 4
  return <div>
    <div className='mb-3 flex flex-wrap items-center justify-between gap-3'>
      <p className='text-sm text-gray-700 dark:text-gray-200'>{year} 年 <strong>{fmt(total)}</strong> 行 · {fmt(active)} 个日期有有效代码</p>
      <label className='text-sm text-gray-500 dark:text-gray-400'>年份 <select value={year} onChange={e => setChosenYear(Number(e.target.value))} className='ml-1 rounded-md border border-gray-300 bg-white px-2 py-1 text-gray-800 dark:border-gray-600 dark:bg-gray-800 dark:text-gray-100'>{years.map(y => <option key={y} value={y}>{y}</option>)}</select></label>
    </div>
    <div className='overflow-x-auto pb-2' role='img' aria-label={`${year}年代码块创建日期热力图，${fmt(total)}行当前有效代码，${fmt(active)}个日期有有效代码`}>
      <div className='w-max' aria-hidden='true'>
        <div className='mb-1 ml-7 grid text-xs text-gray-500 dark:text-gray-400' style={{gridTemplateColumns:`repeat(${n}, 10px)`,columnGap:'3px'}}>{months.map(month => <span key={month.label} className='whitespace-nowrap' style={{gridColumn:month.col}}>{month.label}</span>)}</div>
        <div className='flex gap-1'>
          <div className='grid w-6 grid-rows-7 gap-[3px] text-[10px] leading-[10px] text-gray-500 dark:text-gray-400'>{['','一','','三','','五',''].map((label, i) => <span key={i}>{label}</span>)}</div>
          <div className='flex gap-[3px]'>{weeks.map((week, col) => <div key={col} className='grid grid-rows-7 gap-[3px]'>{week.map((day, row) => {
            const color = !day || day.future ? undefined : colors[level(day.lines)]
            const label = !day ? '不属于本年度' : day.future ? `${day.date}：未来日期` : `${day.date} 创建的代码块：当前 ${fmt(day.lines)} 行有效代码`
            return <div key={row} title={label} className={`h-[10px] w-[10px] rounded-sm ${!color ? 'bg-gray-100 dark:bg-gray-800' : ''}`} style={color ? {backgroundColor:color} : undefined} />
          })}</div>)}</div>
        </div>
      </div>
    </div>
    <p className='sr-only'>{days.filter(day => day.lines > 0).map(day => `${day.date}：${fmt(day.lines)}行`).join('；') || '本年度暂无有效代码'}</p>
    <div className='mt-2 flex flex-wrap items-center justify-between gap-2 text-xs text-gray-500 dark:text-gray-400'>
      <span>每格一天 · 北京时间 · 可横向滑动</span>
      <span className='flex items-center gap-1'>少 {colors.map((color, i) => <span key={color} className='h-[10px] w-[10px] rounded-sm' style={{backgroundColor:color}} title={['0 行','1–9 行','10–49 行','50–99 行','100 行以上'][i]} />)} 多</span>
    </div>
    <p className='mt-3 text-xs leading-5 text-gray-500 dark:text-gray-400'>按代码块创建日期归属其当前有效行数；代码后续修改会改变该日期的数值，并不表示实际阅读时间或当天新增行数。{undatedLines > 0 ? `另有 ${fmt(undatedLines)} 行缺少创建时间，未显示在热力图中。` : ''}</p>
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
  // Remove a stale server-rendered theme root after direct navigation/hydration.
  useEffect(() => {
    const timers = [0, 300, 1200, 3000].map(delay => setTimeout(() => scheduleFixThemeDOM(0), delay))
    return () => timers.forEach(clearTimeout)
  }, [])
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
        <Card title='阅读代码热力图' icon='fas fa-calendar-days'>
          <ReadingHeatmap byDay={stats.byDay || {}} updatedAt={stats.updatedAt} undatedLines={stats.undatedLines || 0} />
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
