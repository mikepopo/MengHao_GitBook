import Head from 'next/head'
import { useMemo, useState } from 'react'

const REVALIDATE_SECONDS = 3600
const RETRY_SECONDS = 300

const fmt = n => Number(n || 0).toLocaleString('zh-CN')
const percent = (part, whole) => (whole > 0 ? (part / whole) * 100 : 0)

function formatTime(value) {
  if (!value) return '—'
  return new Date(value).toLocaleString('zh-CN', {
    timeZone: 'Asia/Shanghai',
    hour12: false
  })
}

function StatCard({ label, value, hint }) {
  return (
    <div className='rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 p-4'>
      <div className='text-sm text-gray-500 dark:text-gray-400'>{label}</div>
      <div className='mt-1 text-2xl font-bold text-gray-900 dark:text-gray-100'>
        {value}
      </div>
      {hint && <div className='mt-1 text-xs text-gray-400'>{hint}</div>}
    </div>
  )
}

function LanguageBar({ languages, total }) {
  if (!total) return null
  return (
    <div className='flex h-3 w-full overflow-hidden rounded-full bg-gray-100 dark:bg-gray-700'>
      {languages.map(lang => (
        <div
          key={lang.key}
          title={`${lang.name} ${percent(lang.code, total).toFixed(1)}%`}
          style={{
            width: `${percent(lang.code, total)}%`,
            backgroundColor: lang.color
          }}
        />
      ))}
    </div>
  )
}

function LanguageDot({ color }) {
  return (
    <span
      className='inline-block h-2.5 w-2.5 shrink-0 rounded-full'
      style={{ backgroundColor: color }}
    />
  )
}

function FolderSection({ folder, totalCode, defaultOpen }) {
  const [open, setOpen] = useState(defaultOpen)
  const title = folder.name || '根目录'
  return (
    <section className='rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800'>
      <button
        type='button'
        onClick={() => setOpen(!open)}
        aria-expanded={open}
        className='flex w-full items-center gap-3 px-4 py-3 text-left'
      >
        <i
          className={`fas ${open ? 'fa-folder-open' : 'fa-folder'} text-yellow-500`}
        />
        <span className='font-semibold text-gray-900 dark:text-gray-100'>
          {title}
        </span>
        <span className='flex items-center gap-1'>
          {folder.languages.map(lang => (
            <LanguageDot key={lang.key} color={lang.color} />
          ))}
        </span>
        <span className='ml-auto text-sm text-gray-500 dark:text-gray-400'>
          {fmt(folder.fileCount)} 个文件 ·{' '}
          <b className='text-gray-900 dark:text-gray-100'>{fmt(folder.code)}</b>{' '}
          行
          <span className='hidden sm:inline'>
            {' '}
            · {percent(folder.code, totalCode).toFixed(1)}%
          </span>
        </span>
        <i
          className={`fas fa-chevron-down text-xs text-gray-400 transition-transform ${open ? 'rotate-180' : ''}`}
        />
      </button>
      {open && (
        <div className='overflow-x-auto border-t border-gray-200 dark:border-gray-700'>
          <table className='w-full text-sm'>
            <thead className='text-gray-500 dark:text-gray-400'>
              <tr>
                <th className='px-4 py-2 text-left font-medium'>文件</th>
                <th className='px-3 py-2 text-left font-medium'>语言</th>
                <th className='px-3 py-2 text-right font-medium'>有效代码</th>
                <th className='px-3 py-2 text-right font-medium'>注释</th>
                <th className='px-3 py-2 text-right font-medium'>空行</th>
                <th className='px-4 py-2 text-right font-medium'>总行数</th>
              </tr>
            </thead>
            <tbody>
              {folder.files.map(file => (
                <tr
                  key={file.path}
                  className='border-t border-gray-100 dark:border-gray-700'
                >
                  <td className='px-4 py-2'>
                    <a
                      href={file.url}
                      target='_blank'
                      rel='noopener noreferrer'
                      className='break-all text-blue-600 hover:underline dark:text-blue-400'
                    >
                      {folder.name
                        ? file.path.slice(folder.name.length + 1)
                        : file.path}
                    </a>
                  </td>
                  <td className='whitespace-nowrap px-3 py-2 text-gray-700 dark:text-gray-300'>
                    <span className='inline-flex items-center gap-1.5'>
                      <LanguageDot color={file.color} />
                      {file.languageName}
                    </span>
                  </td>
                  <td className='px-3 py-2 text-right font-semibold text-gray-900 dark:text-gray-100'>
                    {fmt(file.code)}
                  </td>
                  <td className='px-3 py-2 text-right text-gray-500'>
                    {fmt(file.comment)}
                  </td>
                  <td className='px-3 py-2 text-right text-gray-500'>
                    {fmt(file.blank)}
                  </td>
                  <td className='px-4 py-2 text-right text-gray-500'>
                    {fmt(file.total)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  )
}

export default function CodeStatsPage({
  codeStats: stats,
  codeStatsError: error
}) {
  const languageNames = useMemo(() => {
    const map = {}
    stats?.languages?.forEach(lang => {
      map[lang.key] = lang
    })
    return map
  }, [stats])

  const folders = useMemo(
    () =>
      (stats?.folders || []).map(folder => ({
        ...folder,
        files: folder.files.map(file => ({
          ...file,
          languageName: languageNames[file.language]?.name || file.language,
          color: languageNames[file.language]?.color || '#999'
        }))
      })),
    [stats, languageNames]
  )

  const totals = stats?.totals
  return (
    <>
      <Head>
        <title>代码统计 | Code 仓库</title>
        <meta
          name='description'
          content='Code 仓库各语言、各文件夹的有效代码行数统计'
        />
      </Head>
      <div>
        <main className='mx-auto w-full py-8'>
          <header className='mb-6'>
            <h1 className='text-3xl font-bold text-gray-900 dark:text-gray-100'>
              代码统计
            </h1>
            {stats && (
              <p className='mt-2 text-sm text-gray-500 dark:text-gray-400'>
                统计仓库{' '}
                <a
                  href={stats.repoUrl}
                  target='_blank'
                  rel='noopener noreferrer'
                  className='text-blue-600 hover:underline dark:text-blue-400'
                >
                  {stats.repo}
                </a>{' '}
                的 {stats.branch} 分支 · 提交{' '}
                <a
                  href={stats.commitUrl}
                  target='_blank'
                  rel='noopener noreferrer'
                  className='font-mono text-blue-600 hover:underline dark:text-blue-400'
                >
                  {stats.commitSha.slice(0, 7)}
                </a>{' '}
                · 统计于 {formatTime(stats.generatedAt)}
              </p>
            )}
          </header>

          {!stats && (
            <div className='rounded-xl border border-red-200 bg-red-50 p-4 text-red-700 dark:border-red-800 dark:bg-red-900/30 dark:text-red-300'>
              暂时无法读取 GitHub 仓库，稍后会自动重试。
              {error ? `（${error}）` : ''}
            </div>
          )}

          {stats && (
            <>
              {stats.warnings.map(warning => (
                <div
                  key={warning}
                  className='mb-4 rounded-xl border border-yellow-200 bg-yellow-50 p-3 text-sm text-yellow-800 dark:border-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-200'
                >
                  {warning}
                </div>
              ))}

              <div className='grid grid-cols-2 gap-3 md:grid-cols-4'>
                <StatCard
                  label='有效代码行'
                  value={fmt(totals.code)}
                  hint='不含空行和注释'
                />
                <StatCard label='代码文件' value={fmt(totals.files)} />
                <StatCard label='语言' value={fmt(stats.languages.length)} />
                <StatCard
                  label='注释 / 空行'
                  value={`${fmt(totals.comment)} / ${fmt(totals.blank)}`}
                />
              </div>

              <section className='mt-6 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 p-4'>
                <h2 className='mb-3 font-semibold text-gray-900 dark:text-gray-100'>
                  按语言
                </h2>
                <LanguageBar languages={stats.languages} total={totals.code} />
                <ul className='mt-4 grid gap-2 sm:grid-cols-2'>
                  {stats.languages.map(lang => (
                    <li
                      key={lang.key}
                      className='flex items-center gap-2 text-sm'
                    >
                      <LanguageDot color={lang.color} />
                      <span className='text-gray-900 dark:text-gray-100'>
                        {lang.name}
                      </span>
                      <span className='text-gray-400'>
                        {fmt(lang.files)} 个文件
                      </span>
                      <span className='ml-auto font-semibold text-gray-900 dark:text-gray-100'>
                        {fmt(lang.code)} 行
                      </span>
                      <span className='w-14 text-right text-gray-400'>
                        {percent(lang.code, totals.code).toFixed(1)}%
                      </span>
                    </li>
                  ))}
                </ul>
                {stats.languages.length === 0 && (
                  <p className='text-sm text-gray-500'>
                    仓库中还没有可统计的代码文件。
                  </p>
                )}
              </section>

              <h2 className='mt-8 mb-3 font-semibold text-gray-900 dark:text-gray-100'>
                按文件夹
              </h2>
              <div className='space-y-3'>
                {folders.map(folder => (
                  <FolderSection
                    key={folder.name || '__root__'}
                    folder={folder}
                    totalCode={totals.code}
                    defaultOpen={folders.length <= 3}
                  />
                ))}
              </div>

              <p className='mt-8 text-xs leading-relaxed text-gray-400'>
                有效代码行 = 含代码的行，不含空行、纯注释行和 Python
                文档字符串。依赖、虚拟环境和构建目录（如
                node_modules、venv、build、__pycache__）不计入。
                {stats.skipped.unsupported > 0 &&
                  ` 另有 ${fmt(stats.skipped.unsupported)} 个非代码文件未统计。`}{' '}
                页面每小时自动从 GitHub 更新一次。
              </p>
            </>
          )}
        </main>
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
