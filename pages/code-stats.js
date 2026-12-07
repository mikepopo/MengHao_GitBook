import { scheduleFixThemeDOM } from '@/themes/theme'
import Head from 'next/head'
import { useEffect } from 'react'

// 每 10 分钟自动从 GitHub 重新统计
const REVALIDATE_SECONDS = 600
const RETRY_SECONDS = 120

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

function fileName(path) {
  return String(path).split('/').pop()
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
      <div className='flex h-32 items-end gap-1.5'>
        {weekly.map(week => (
          <div
            key={week.label}
            className='group flex h-full flex-1 flex-col items-center justify-end'
          >
            <span className='mb-1 text-[10px] text-gray-500 opacity-0 transition-opacity group-hover:opacity-100'>
              {week.commits}
            </span>
            <div
              title={`${week.label} 当周：${week.commits} 次提交`}
              className='w-full rounded-t-md'
              style={{
                height: `${Math.max(week.commits ? 8 : 3, percent(week.commits, max))}%`,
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

export default function CodeStatsPage({
  codeStats: stats,
  codeStatsError: error
}) {
  const colorOf = key =>
    stats?.languages.find(lang => lang.key === key)?.color || '#9ca3af'
  const nameOf = key =>
    stats?.languages.find(lang => lang.key === key)?.name || key
  const totals = stats?.totals

  // 主题布局是动态加载的，水合后可能残留一份服务端渲染的布局，与其他页面一样清理掉
  useEffect(() => {
    const timers = [0, 300, 1200, 3000].map(delay =>
      setTimeout(() => scheduleFixThemeDOM(0), delay)
    )
    return () => timers.forEach(clearTimeout)
  }, [])
  const topMax = stats?.topFiles?.[0]?.code || 0
  const commitTotal = stats
    ? `${fmt(stats.commits.total)}${stats.commits.totalIsExact ? '' : '+'}`
    : '0'

  return (
    <>
      <Head>
        <title>代码统计 | Code 仓库</title>
        <meta
          name='description'
          content='Code 仓库有效代码行数统计：语言分布、文件排行与提交活跃度'
        />
      </Head>
      <div className='mx-auto w-full py-8'>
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
              暂时无法读取 GitHub 仓库，稍后会自动重试。
              {error ? `（${error}）` : ''}
            </p>
          )}
        </header>

        {stats && (
          <>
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
                icon='fas fa-file-code'
                label='代码文件'
                value={fmt(totals.files)}
              />
              <MiniStat
                icon='fas fa-layer-group'
                label='编程语言'
                value={fmt(totals.languages)}
              />
              <MiniStat
                icon='fas fa-scale-balanced'
                label='平均每个文件'
                value={`${fmt(totals.average)} 行`}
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
            </div>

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
              <div className='mt-4 grid gap-3 sm:grid-cols-2'>
                {stats.languages.map(lang => (
                  <div
                    key={lang.key}
                    className='rounded-2xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 p-4'
                    style={{ borderTopColor: lang.color, borderTopWidth: 4 }}
                  >
                    <div className='flex items-center gap-2'>
                      <Dot color={lang.color} size='h-3 w-3' />
                      <span className='font-semibold text-gray-900 dark:text-gray-100'>
                        {lang.name}
                      </span>
                      <span className='ml-auto text-xs text-gray-400'>
                        占比 {pct(lang.code, totals.code)}
                      </span>
                    </div>
                    <div className='mt-2 text-2xl font-bold text-gray-900 dark:text-gray-100'>
                      {fmt(lang.code)}{' '}
                      <span className='text-sm font-normal text-gray-500'>
                        行
                      </span>
                    </div>
                    <div className='mt-3 grid grid-cols-3 gap-2 text-center text-xs'>
                      <div className='rounded-lg bg-gray-50 dark:bg-gray-900 py-2'>
                        <div className='font-semibold text-gray-900 dark:text-gray-100'>
                          {fmt(lang.files)}
                        </div>
                        <div className='text-gray-400'>文件</div>
                      </div>
                      <div className='rounded-lg bg-gray-50 dark:bg-gray-900 py-2'>
                        <div className='font-semibold text-gray-900 dark:text-gray-100'>
                          {fmt(lang.average)}
                        </div>
                        <div className='text-gray-400'>平均行数</div>
                      </div>
                      <div className='rounded-lg bg-gray-50 dark:bg-gray-900 py-2'>
                        <div className='font-semibold text-gray-900 dark:text-gray-100'>
                          {fmt(lang.largest)}
                        </div>
                        <div className='text-gray-400'>最大文件</div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {stats.topFiles.length > 0 && (
              <Card
                title='代码最多的文件'
                icon='fas fa-trophy'
                className='mt-4'
              >
                <ol className='space-y-3'>
                  {stats.topFiles.map((file, index) => (
                    <li key={file.path} className='flex items-center gap-3'>
                      <span
                        className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-bold ${
                          index < 3
                            ? 'text-white'
                            : 'bg-gray-100 text-gray-500 dark:bg-gray-700 dark:text-gray-300'
                        }`}
                        style={
                          index < 3
                            ? {
                                backgroundColor: [
                                  '#f59e0b',
                                  '#94a3b8',
                                  '#b45309'
                                ][index]
                              }
                            : undefined
                        }
                      >
                        {index + 1}
                      </span>
                      <div className='min-w-0 flex-1'>
                        <div className='flex items-center gap-2 text-sm'>
                          <a
                            href={file.url}
                            target='_blank'
                            rel='noopener noreferrer'
                            title={file.path}
                            className='truncate font-medium text-gray-900 hover:text-green-600 dark:text-gray-100'
                          >
                            {fileName(file.path)}
                          </a>
                          {file.path.includes('/') && (
                            <span className='hidden truncate text-xs text-gray-400 sm:inline'>
                              {file.path.slice(0, file.path.lastIndexOf('/'))}
                            </span>
                          )}
                          <span className='ml-auto shrink-0 font-semibold text-gray-900 dark:text-gray-100'>
                            {fmt(file.code)} 行
                          </span>
                        </div>
                        <div className='mt-1.5 flex items-center gap-2'>
                          <div className='h-1.5 flex-1 overflow-hidden rounded-full bg-gray-100 dark:bg-gray-700'>
                            <div
                              className='h-full rounded-full'
                              style={{
                                width: `${Math.max(2, percent(file.code, topMax))}%`,
                                backgroundColor: colorOf(file.language)
                              }}
                            />
                          </div>
                          <span className='w-20 shrink-0 text-right text-xs text-gray-400'>
                            {nameOf(file.language)}
                          </span>
                        </div>
                      </div>
                    </li>
                  ))}
                </ol>
              </Card>
            )}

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
              文档字符串），依赖与构建目录不计入。页面每 10 分钟自动从 GitHub
              同步，推送代码后无需任何操作。
            </p>
          </>
        )}
      </div>
    </>
  )
}

export async function getStaticProps({ locale }) {
  const { fetchCodeStats } = await import('@/lib/codeStats/github')
  const { fetchGlobalAllData } = await import('@/lib/db/SiteDataApi')

  // 站点导航等公共数据（失败时页面仍可单独展示统计结果）
  let siteProps = {}
  try {
    siteProps = await fetchGlobalAllData({ from: 'code-stats', locale })
    delete siteProps.allPages
  } catch (error) {
    console.error('[code-stats] site data', error)
  }

  try {
    const codeStats = await fetchCodeStats()
    return {
      props: { ...siteProps, codeStats, codeStatsError: null },
      revalidate: REVALIDATE_SECONDS
    }
  } catch (error) {
    console.error('[code-stats]', error)
    // 构建时失败也要能完成部署；运行时重新生成失败则抛错，让 Next.js 保留上一次成功的页面
    if (process.env.NEXT_PHASE === 'phase-production-build') {
      return {
        props: {
          ...siteProps,
          codeStats: null,
          codeStatsError: String(error.message || error)
        },
        revalidate: RETRY_SECONDS
      }
    }
    throw error
  }
}
