import { siteConfig } from '@/lib/config'
import Collapse from '@/components/Collapse'
import { useGlobal } from '@/lib/global'
import { useRouter } from 'next/router'
import { useEffect, useState } from 'react'
import CONFIG from '../config'
import BlogPostCard from './BlogPostCard'
import NavPostItem from './NavPostItem'
import { buildCourseNavigation } from './courseNavigation.mjs'

/**
 * 博客列表滚动分页
 * @param posts 所有文章
 * @param tags 所有标签
 * @returns {JSX.Element}
 * @constructor
 */
const NavPostList = props => {
  const { filteredNavPages } = props
  const { locale, currentSearch } = useGlobal()
  const router = useRouter()

  const pathname = decodeURIComponent(router.asPath.split('?')[0]).replace(/\/+$/, '')
  const currentCourseSlug = pathname.split('/').filter(Boolean)[0]
  const coursePage = (props.coursePages || []).find(course => course.slug === currentCourseSlug)
  const coursePosts = (filteredNavPages || [])
    .filter(post => post.course === coursePage?.course)
    .slice()
    .sort((a, b) => {
      const orderA = Number(a.order) || 9999
      const orderB = Number(b.order) || 9999
      return orderA - orderB || String(a.title).localeCompare(String(b.title), 'zh-CN')
    })

  // 按分类将文章分组成文件夹
  const categoryFolders = groupArticles(filteredNavPages)

  // 存放被展开的分组
  const [expandedGroups, setExpandedGroups] = useState([])
  const [expandedChapters, setExpandedChapters] = useState([])
  const { chapters, ungrouped } = buildCourseNavigation(coursePosts)

  useEffect(() => {
    if (!coursePage) return
    const activeChapter = chapters.find(chapter =>
      chapter.page?.href === pathname || chapter.items.some(post => post.href === pathname)
    )
    setExpandedChapters(activeChapter ? [activeChapter.name] : chapters.length ? [chapters[0].name] : [])
    // A route or search result change resets the active chapter; clicking a toggle does not.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pathname, filteredNavPages, coursePage?.slug])

  const toggleChapter = name => {
    setExpandedChapters(current => current.includes(name)
      ? current.filter(item => item !== name)
      : [...current, name])
  }

  // 是否排他折叠，一次只展开一个文件夹
  const GITBOOK_EXCLUSIVE_COLLAPSE = siteConfig(
    'GITBOOK_EXCLUSIVE_COLLAPSE',
    null,
    CONFIG
  )

  useEffect(() => {
    // 展开文件夹
    setTimeout(() => {
      const currentPath = decodeURIComponent(router.asPath.split('?')[0])
      const defaultOpenIndex = getDefaultOpenIndexByPath(
        categoryFolders,
        currentPath
      )
      setExpandedGroups([defaultOpenIndex])
    }, 500)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [router, filteredNavPages])

  // 折叠项切换，当折叠或展开数组时会调用
  const toggleItem = index => {
    let newExpandedGroups = [...expandedGroups] // 创建一个新的展开分组数组

    // 如果expandedGroups中不存在，增加入，若存在则移除
    if (expandedGroups.includes(index)) {
      // 如果expandedGroups中包含index，则移除index
      newExpandedGroups = newExpandedGroups.filter(
        expandedIndex => expandedIndex !== index
      )
    } else {
      // 如果expandedGroups中不包含index，则加入index
      newExpandedGroups.push(index)
    }
    // 是否排他
    if (GITBOOK_EXCLUSIVE_COLLAPSE) {
      // 如果折叠菜单排他性为 true，则只展开当前分组，关闭其他已展开的分组
      newExpandedGroups = newExpandedGroups.filter(
        expandedIndex => expandedIndex === index
      )
    }

    // 更新展开分组数组
    setExpandedGroups(newExpandedGroups)
  }


  if (coursePage) {
    const courseIntro = {
      id: 'course-' + coursePage.slug,
      title: '课程介绍',
      href: coursePage.href || '/' + coursePage.slug
    }

    return (
      <div id='posts-wrapper' className='w-full flex-grow space-y-0.5 pr-4 tracking-wider'>
        <div className='mb-3 border-b border-gray-200 px-2 pb-3 dark:border-gray-800'>
          <div className='text-base font-semibold text-gray-900 dark:text-gray-100'>
            {coursePage.title}
          </div>
          {coursePage.summary && (
            <p className='mt-1 line-clamp-2 text-xs leading-5 text-gray-500 dark:text-gray-400'>
              {coursePage.summary}
            </p>
          )}
        </div>
        <BlogPostCard className='mb-2' post={courseIntro} />
        <div className='px-2 py-2 text-xs font-semibold tracking-wider text-gray-400'>
          章节目录
        </div>
        {coursePosts.length > 0 ? (
          <>
            {chapters.map(chapter => {
              const expanded = expandedChapters.includes(chapter.name)
              return (
                <div key={chapter.name}>
                  <div className='flex items-center rounded-md hover:bg-gray-50 dark:hover:bg-gray-900'>
                    {chapter.page ? (
                      <div className='min-w-0 flex-1'>
                        <BlogPostCard className='text-sm py-2 font-medium' post={chapter.page} />
                      </div>
                    ) : (
                      <button type='button' onClick={() => toggleChapter(chapter.name)}
                        aria-expanded={expanded} className='min-w-0 flex-1 px-2 py-2 text-left text-sm font-medium'>
                        {chapter.name}
                      </button>
                    )}
                    <button type='button' onClick={() => toggleChapter(chapter.name)}
                      aria-expanded={expanded} aria-label={`${expanded ? '收起' : '展开'}${chapter.name}`}
                      className='shrink-0 rounded-md px-3 py-2 text-gray-500 hover:text-gray-900 dark:hover:text-gray-200'>
                      <i aria-hidden='true' className={`fas fa-chevron-left transition-transform ${expanded ? '-rotate-90' : ''}`} />
                    </button>
                  </div>
                  <Collapse isOpen={expanded} onHeightChange={props.onHeightChange}>
                    {chapter.items.length ? chapter.items.map(post => (
                      <div key={post.id || post.href} className='ml-3 border-l border-gray-200 pl-3 dark:border-gray-700'>
                        <BlogPostCard className='text-sm py-2' post={post} />
                      </div>
                    )) : <p className='ml-6 px-2 py-2 text-xs text-gray-400'>暂无文章</p>}
                  </Collapse>
                </div>
              )
            })}
            {ungrouped.map((post, index) => (
              <div key={post.id || post.href} className='ml-1 flex items-start gap-1'>
                <span className='w-5 shrink-0 pt-2 text-right text-xs text-gray-400'>
                  {post.order || index + 1}.
                </span>
                <div className='min-w-0 flex-1'>
                  <BlogPostCard className='text-sm py-2' post={post} />
                </div>
              </div>
            ))}
          </>
        ) : (
          <p className='px-2 py-3 text-sm text-gray-400'>课程内容正在整理中</p>
        )}
      </div>
    )
  }

  // 空数据返回
  if (!categoryFolders || categoryFolders.length === 0) {
    // 空白内容
    return (
      <div className='flex w-full items-center justify-center min-h-screen mx-auto md:-mt-20'>
        <p className='text-gray-500 dark:text-gray-300'>
          {locale.COMMON.NO_RESULTS_FOUND}{' '}
          {currentSearch && <div>{currentSearch}</div>}
        </p>
      </div>
    )
  }
  // 如果href
  const homePost = {
    id: '-1',
    title: '首页',
    href: '/'
  }

  return (
    <div
      id='posts-wrapper'
      className='w-full flex-grow space-y-0.5 pr-4 tracking-wider'>
      {/* 当前文章 */}
      <BlogPostCard className='mb-4' post={homePost} />

      {/* 文章列表 */}
      {categoryFolders?.map((group, index) => (
        <NavPostItem
          key={index}
          group={group}
          onHeightChange={props.onHeightChange}
          expanded={expandedGroups.includes(index)} // 将展开状态传递给子组件
          toggleItem={() => toggleItem(index)} // 将切换函数传递给子组件
        />
      ))}
    </div>
  )
}

// 按照分类将文章分组成文件夹
function groupArticles(filteredNavPages) {
  if (!filteredNavPages) {
    return []
  }
  const groups = []
  const AUTO_SORT = siteConfig('GITBOOK_AUTO_SORT', true, CONFIG)

  for (let i = 0; i < filteredNavPages.length; i++) {
    const item = filteredNavPages[i]
    const categoryName = item?.category ? item?.category : '' // 将category转换为字符串

    let existingGroup = null
    // 开启自动分组排序；将同分类的自动归到同一个文件夹，忽略Notion中的排序
    if (AUTO_SORT) {
      existingGroup = groups.find(group => group.category === categoryName) // 搜索同名的最后一个分组
    } else {
      existingGroup = groups[groups.length - 1] // 获取最后一个分组
    }

    // 添加数据
    if (existingGroup && existingGroup.category === categoryName) {
      existingGroup.items.push(item)
    } else {
      groups.push({ category: categoryName, items: [item] })
    }
  }
  return groups
}

/**
 * 查看当前路由需要展开的菜单索引
 * 路过都没有，则返回0，即默认展开第一个
 * @param {*} categoryFolders
 * @param {*} path
 * @returns {number} 返回需要展开的菜单索引
 */
function getDefaultOpenIndexByPath(categoryFolders, path) {
  // 查找满足条件的第一个索引
  const index = categoryFolders.findIndex(group => {
    return group.items.some(post => path === post.href)
  })

  // 如果找到满足条件的索引，则设置为该索引
  if (index !== -1) {
    return index
  }

  return 0
}
export default NavPostList
