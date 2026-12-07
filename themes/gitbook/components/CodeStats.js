import { useEffect, useState } from 'react'

// 页面打开时刷新，之后每 10 分钟重新请求。
const REFRESH_MS = 10 * 60 * 1000

const fmt = n => Number(n || 0).toLocaleString('en-US')
const percent = (part, whole) => (whole > 0 ? (part / whole) * 100 : 0)
const pct = (part, whole) => `${percent(part, whole).toFixed(1)}%`

/** 固定按北京时间格式化，保证服务端与浏览器渲染一致 */
function formatChinaTime(value, withTime = true) {
  const time = new Date(value).getTime()
  if (!Number.isFinite(time)) return '—'
  const d = new Date(time + 8 * 60 * 60 * 1000)
  const pad = n => String(n).padStart(2, '0')
  const date = `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}`
  return withTime
    ? `${date} ${pad(d.getUTCHours())}:${pad(d.getUTCMinutes())}`
    : date
}

function Card({ title, icon, children, className = '' }) {
  return (
    <section
      className={`rounded-2xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 p-5 ${className}`}
    >
      {title && (
        <h2 className='mb-4 flex items-center gap-2 text-base font-semibold text-gray-900 dark:text-gray-100'>
          {icon && (
            <i className={`${icon} text-green-600`} aria-hidden='true' />
          )}
          {title}
        </h2>
      )}
      {children}
    </section>
  )
}

function MiniStat({ icon, label, value, hint }) {
  return (
    <div className='rounded-2xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 p-4'>
      <div className='flex items-center gap-2 text-xs text-gray-500 dark:text-gray-400'>
        <i className={icon} aria-hidden='true' />
        {label}
      </div>
      <div className='mt-2 text-2xl font-bold text-gray-900 dark:text-gray-100'>
        {value}
      </div>
      {hint && (
        <div className='mt-1 truncate text-xs text-gray-400'>{hint}</div>
      )}
    </div>
  )
}

function Dot({ color, size = 'h-2.5 w-2.5' }) {
  return (
    <span
      aria-hidden='true'
      className={`inline-block shrink-0 rounded-full ${size}`}
      style={{ backgroundColor: color }}
    />
  )
}

function Donut({ languages, total }) {
  let offset = 0
  return (
    <svg
      viewBox='0 0 42 42'
      className='h-44 w-44 shrink-0'
      role='img'
      aria-label='语言分布'
    >
      <circle
        cx='21'
        cy='21'
        r='15.915'
        fill='none'
        stroke='currentColor'
        strokeWidth='6'
        className='text-gray-100 dark:text-gray-700'
      />
      {total > 0 &&
        languages.map(lang => {
          const share = percent(lang.code, total)
          const circle = (
            <circle
              key={lang.key}
              cx='21'
              cy='21'
              r='15.915'
              fill='none'
              stroke={lang.color}
              strokeWidth='6'
              strokeDasharray={`${share} ${100 - share}`}
              strokeDashoffset={25 - offset}
            >
              <title>{`${lang.name} ${pct(lang.code, total)}`}</title>
            </circle>
          )
          offset += share
          return circle
        })}
      <text
        x='21'
        y='20'
        textAnchor='middle'
        className='fill-current text-gray-900 dark:text-gray-100'
        style={{ fontSize: '6px', fontWeight: 700 }}
      >
        {languages.length}
      </text>
      <text
        x='21'
        y='26'
        textAnchor='middle'
        className='fill-current text-gray-400'
        style={{ fontSize: '3px' }}
      >
        种语言
      </text>
    </svg>
  )
}

function ActivityChart({ weekly }) {
  const max = Math.max(1, ...weekly.map(w => w.commits))
  return (
    <div>
      <div className='flex h-32 items-end gap-1.5' role='img' aria-label={`近12周每周提交次数：${weekly.map(w => `${w.label} ${w.commits}次`).join('，')}`}>
        {weekly.map(week => (
          <div
            key={week.label}
            className='group flex h-full flex-1 flex-col items-center justify-end'
          >
            <span className='mb-1 text-[11px] text-gray-500 dark:text-gray-400'>
              {week.commits}
            </span>
            <div
              title={`${week.label} 当周：${week.commits} 次提交`}
              className='w-full rounded-t-md'
              style={{
                height: `${Math.max(week.commits ? 8 : 3, percent(week.commits, max) * 0.8)}%`,
                backgroundColor: week.commits
                  ? '#16a34a'
                  : 'rgba(156,163,175,0.25)'
              }}
            />
          </div>
        ))}
      </div>
      <div className='mt-2 flex gap-1.5 text-[10px] text-gray-400'>
        {weekly.map((week, index) => (
          <span key={week.label} className='flex-1 text-center'>
            {index % 3 === 0 || index === weekly.length - 1 ? week.label : ''}
          </span>
        ))}
      </div>
    </div>
  )
}

function AnnualActivity({ annual }) {
  const { year, weeks, complete, total, activeDays } = annual
  const cells = weeks.flat().filter(Boolean)
  const description = cells.filter(day => !day.future).map(day => `${day.date}：${day.commits === null ? '数据不完整' : `${day.commits} 次`}`).join('；')
  const months = []
  weeks.forEach((week, index) => week.forEach(day => {
    if (day && day.date.endsWith('-01')) months.push({ column: index + 1, label: `${Number(day.date.slice(5, 7))}月` })
  }))
  const colors = ['#ebedf0', '#9be9a8', '#40c463', '#30a14e', '#216e39']
  return (
    <div>
      <div className='mb-3 flex flex-wrap items-baseline justify-between gap-2'>
        <p className='text-sm text-gray-700 dark:text-gray-200'>{year} 年{complete ? '' : '至少 '}<strong>{fmt(total)}</strong> 次提交 · {complete ? '' : '至少 '}{fmt(activeDays)} 个活跃日</p>
        <p className='text-xs text-gray-500 dark:text-gray-400'>Code 默认分支 · 北京时间</p>
      </div>
      {!complete && <p className='mb-3 text-xs text-amber-700 dark:text-amber-300'>只读取最近 1,000 次提交，较早记录可能缺失；空白格不代表没有提交。</p>}
      <div className='overflow-x-auto pb-2' role='img' aria-label={`${year} 年 Code 仓库提交热力图。${complete ? '' : '数据不完整，'}${total} 次已记录提交，${activeDays} 个活跃日。`}>
        <div className='w-max' aria-hidden='true'>
          <div className='ml-7 mb-1 grid text-xs text-gray-500 dark:text-gray-400' style={{gridTemplateColumns: `repeat(${weeks.length}, 10px)`, columnGap: '3px'}}>
            {months.map(month => <span key={month.label} className='whitespace-nowrap' style={{gridColumn: month.column}}>{month.label}</span>)}
          </div>
          <div className='flex gap-1'>
            <div className='grid w-6 grid-rows-7 gap-[3px] text-[10px] leading-[10px] text-gray-500 dark:text-gray-400'>
              {['', '一', '', '三', '', '五', ''].map((label, i) => <span key={i}>{label}</span>)}
            </div>
            <div className='flex gap-[3px]'>
              {weeks.map((week, index) => (
                <div key={index} className='grid grid-rows-7 gap-[3px]'>
                  {week.map((day, dayIndex) => {
                    const count = day?.commits
                    const color = count === null || count === undefined ? undefined : colors[Math.min(count, 4)]
                    const label = !day ? '' : day.future ? `${day.date}：未来日期` : count === null ? `${day.date}：数据不完整` : `${day.date}：${count} 次提交`
                    return <div key={dayIndex} title={label} className={`h-[10px] w-[10px] rounded-sm ${day && count === null ? 'border border-dashed border-gray-300 dark:border-gray-600' : ''}`} style={color ? {backgroundColor: color} : undefined} />
                  })}
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
      <p className='sr-only'>{description}</p>
      <div className='mt-2 flex flex-wrap items-center justify-between gap-2 text-xs text-gray-500 dark:text-gray-400'>
        <span>每格一天，横向滑动可查看全年</span>
        <span className='flex items-center gap-1'>少 {colors.map((color, i) => <span key={color} className='h-[10px] w-[10px] rounded-sm' style={{backgroundColor:color}} title={`${i === 4 ? '4+' : i} 次提交`} />)} 多</span>
      </div>
    </div>
  )
}

export default function CodeStats() {
  const [stats, setStats] = useState(null)
  const [error, setError] = useState(false)
  useEffect(() => {
    let active = true
    const refresh = async () => {
      try {
        const response = await fetch('/api/code-stats')
        if (!response.ok) throw new Error('Statistics unavailable')
        const data = await response.json()
        if (active) { setStats(data); setError(false) }
      } catch (_) {
        // 若本次同步失败，继续显示当前页面已有的上次结果。
        if (active) setError(true)
      }
    }
    refresh()
    const timer = setInterval(refresh, REFRESH_MS)
    return () => { active = false; clearInterval(timer) }
  }, [])
  const totals = stats?.totals
  const weekly = stats?.commits.weekly || []
  const activeWeeks = weekly.filter(week => week.commits > 0).length
  const recentFourWeeks = weekly.slice(-4).reduce((sum, week) => sum + week.commits, 0)
  const commitTotal = stats
    ? `${fmt(stats.commits.total)}${stats.commits.totalIsExact ? '' : '+'}`
    : '0'

  return (
    <>
      <div id='code-stats' className='mx-auto w-full py-8'>
        <header
          className='relative overflow-hidden rounded-3xl p-6 text-white sm:p-8'
          style={{
            background:
              'linear-gradient(135deg, #15803d 0%, #0d9488 55%, #0369a1 100%)'
          }}
        >
          <i
            className='fas fa-code pointer-events-none absolute -right-4 -bottom-6 text-9xl opacity-10'
            aria-hidden='true'
          />
          <div className='flex items-center gap-2 text-sm text-white/80'>
            <i className='fas fa-chart-line' aria-hidden='true' />
            代码统计
          </div>
          {stats ? (
            <>
              <div className='mt-3 text-5xl font-extrabold tracking-tight sm:text-6xl'>
                {fmt(totals.code)}
              </div>
              <div className='mt-1 text-white/90'>行有效代码</div>
              <div className='mt-5 flex flex-wrap gap-x-4 gap-y-1 text-xs text-white/80'>
                <a
                  href={stats.repoUrl}
                  target='_blank'
                  rel='noopener noreferrer'
                  className='hover:underline'
                >
                  <i className='fab fa-github mr-1' aria-hidden='true' />
                  {stats.repo}
                </a>
                <a
                  href={stats.commitUrl}
                  target='_blank'
                  rel='noopener noreferrer'
                  className='font-mono hover:underline'
                >
                  <i className='fas fa-code-commit mr-1' aria-hidden='true' />
                  {stats.commitSha.slice(0, 7)}
                </a>
                <span>
                  <i className='fas fa-rotate mr-1' aria-hidden='true' />
                  同步于 {formatChinaTime(stats.generatedAt)}
                </span>
              </div>
            </>
          ) : (
            <p className='mt-4 text-white/90'>
              {error ? '暂时无法读取 GitHub 仓库，稍后会自动重试。' : '正在加载代码统计…'}
            </p>
          )}
        </header>

        {stats && (
          <>
            {error && <p className='mt-3 text-sm text-amber-700 dark:text-amber-300'>更新暂时失败，显示本次打开页面以来的上次成功结果。</p>}
            {stats.warnings.map(warning => (
              <div
                key={warning}
                className='mt-4 rounded-xl border border-yellow-200 bg-yellow-50 p-3 text-sm text-yellow-800 dark:border-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-200'
              >
                {warning}
              </div>
            ))}

            <div className='mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4'>
              <MiniStat
                icon='fas fa-layer-group'
                label='编程语言'
                value={fmt(totals.languages)}
              />
              <MiniStat
                icon='fas fa-code-branch'
                label='累计提交'
                value={commitTotal}
                hint={
                  stats.lastCommitAt
                    ? `最近 ${formatChinaTime(stats.lastCommitAt, false)}`
                    : ''
                }
              />
              <MiniStat
                icon='fas fa-calendar-week'
                label='近 4 个自然周提交'
                value={`${fmt(recentFourWeeks)} 次`}
                hint='包含本周'
              />
              <MiniStat
                icon='fas fa-bolt'
                label='近 12 周活跃周数'
                value={`${fmt(activeWeeks)} / 12`}
                hint='有提交的周数'
              />
            </div>
            {!stats.commits.totalIsExact && (
              <p className='mt-3 text-xs text-gray-500 dark:text-gray-400'>
                提交记录限取最近 1,000 次，累计提交和近 12 周活跃情况可能不完整。
              </p>
            )}

            <Card title='语言分布' icon='fas fa-chart-pie' className='mt-4'>
              {stats.languages.length === 0 ? (
                <p className='text-sm text-gray-500'>
                  仓库中还没有可统计的代码文件。
                </p>
              ) : (
                <div className='flex flex-col items-center gap-6 sm:flex-row'>
                  <Donut languages={stats.languages} total={totals.code} />
                  <ul className='w-full space-y-3'>
                    {stats.languages.map(lang => (
                      <li key={lang.key}>
                        <div className='flex items-center gap-2 text-sm'>
                          <Dot color={lang.color} />
                          <span className='font-medium text-gray-900 dark:text-gray-100'>
                            {lang.name}
                          </span>
                          <span className='ml-auto font-semibold text-gray-900 dark:text-gray-100'>
                            {fmt(lang.code)} 行
                          </span>
                          <span className='w-14 text-right text-xs text-gray-400'>
                            {pct(lang.code, totals.code)}
                          </span>
                        </div>
                        <div className='mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-gray-100 dark:bg-gray-700'>
                          <div
                            className='h-full rounded-full'
                            style={{
                              width: pct(lang.code, totals.code),
                              backgroundColor: lang.color
                            }}
                          />
                        </div>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </Card>

            {stats.languages.length > 0 && (
              <section className='mt-4' aria-label='各语言有效代码'>
                <div className='mb-3 text-sm font-semibold text-gray-700 dark:text-gray-200'>各语言有效代码</div>
                <div className='grid gap-3 sm:grid-cols-2'>
                  {stats.languages.map(lang => (
                    <div key={lang.key} className='rounded-2xl border border-gray-200 bg-white p-4 dark:border-gray-700 dark:bg-gray-800' style={{borderTop: `4px solid ${lang.color}`}}>
                      <div className='flex items-center gap-2'><Dot color={lang.color} /><span className='font-semibold text-gray-900 dark:text-gray-100'>{lang.name}</span><span className='ml-auto text-sm text-gray-500 dark:text-gray-400'>占比 {pct(lang.code, totals.code)}</span></div>
                      <div className='mt-3 text-2xl font-bold text-gray-900 dark:text-gray-100'>{fmt(lang.code)} <span className='text-sm font-normal text-gray-500'>行有效代码</span></div>
                    </div>
                  ))}
                </div>
              </section>
            )}

            <Card title={`${stats.commits.annual.year} 年提交热力图`} icon='fas fa-calendar-days' className='mt-4'>
              <AnnualActivity annual={stats.commits.annual} />
            </Card>

            <div className='mt-4 grid gap-4 sm:grid-cols-5'>
              <Card
                title='近 12 周提交'
                icon='fas fa-fire'
                className='sm:col-span-3'
              >
                <ActivityChart weekly={stats.commits.weekly} />
              </Card>
              <Card
                title='最近提交'
                icon='fas fa-clock-rotate-left'
                className='sm:col-span-2'
              >
                <ul className='space-y-3'>
                  {stats.commits.recent.map(commit => (
                    <li key={commit.sha} className='text-sm'>
                      <a
                        href={commit.url}
                        target='_blank'
                        rel='noopener noreferrer'
                        className='line-clamp-2 text-gray-900 hover:text-green-600 dark:text-gray-100'
                      >
                        {commit.message || '(无提交说明)'}
                      </a>
                      <div className='mt-0.5 text-xs text-gray-400'>
                        <span className='font-mono'>{commit.sha}</span> ·{' '}
                        {formatChinaTime(commit.date)}
                      </div>
                    </li>
                  ))}
                </ul>
              </Card>
            </div>

            <p className='mt-6 text-xs leading-relaxed text-gray-400'>
              只统计有效代码行（不含空行、注释和 Python
              文档字符串），依赖与构建目录不计入。打开页面时同步，停留期间每 10 分钟检查一次更新。
            </p>
          </>
        )}
      </div>
    </>
  )
}

