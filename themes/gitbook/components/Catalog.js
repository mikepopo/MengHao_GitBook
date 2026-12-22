import throttle from 'lodash.throttle'
import { uuidToId } from 'notion-utils'
import { useCallback, useEffect, useState } from 'react'

/**
 * 目录导航组件
 * @param toc
 * @returns {JSX.Element}
 * @constructor
 */
const Catalog = ({ post, scrollInParent = false }) => {
  const toc = post?.toc
  // 同步选中目录事件
  const [activeSection, setActiveSection] = useState(null)

  // 监听滚动事件
  useEffect(() => {
    window.addEventListener('scroll', actionSectionScrollSpy, { passive: true })
    actionSectionScrollSpy()
    return () => {
      window.removeEventListener('scroll', actionSectionScrollSpy)
    }
  }, [post])

  const throttleMs = 200
  const actionSectionScrollSpy = useCallback(
    throttle(() => {
      const sections = document.getElementsByClassName('notion-h')
      let prevBBox = null
      let currentSectionId = null
      for (let i = 0; i < sections.length; ++i) {
        const section = sections[i]
        if (!section || !(section instanceof Element) || !section.getClientRects().length) continue
        if (!currentSectionId) {
          currentSectionId = section.getAttribute('data-id')
        }
        const bbox = section.getBoundingClientRect()
        const prevHeight = prevBBox ? bbox.top - prevBBox.bottom : 0
        const offset = Math.max(150, prevHeight / 4)
        // GetBoundingClientRect returns values relative to viewport
        if (bbox.top - offset < 0) {
          currentSectionId = section.getAttribute('data-id')
          prevBBox = bbox
          continue
        }
        // No need to continue loop, if last element has been detected
        break
      }
      setActiveSection(currentSectionId)
      // Keep the active heading visible without assuming a fixed row height:
      // long headings can wrap onto multiple lines.
      if (currentSectionId) {
        for (const wrapper of document.getElementsByClassName('toc-wrapper')) {
          const item = Array.from(wrapper.querySelectorAll('a')).find(
            link => link.getAttribute('href') === `#${currentSectionId}`
          )
          if (!item) continue
          const scroller = scrollInParent
            ? wrapper.closest('[data-catalog-scroll-container]') || wrapper
            : wrapper
          const itemRect = item.getBoundingClientRect()
          const scrollRect = scroller.getBoundingClientRect()
          if (itemRect.top < scrollRect.top) {
            scroller.scrollTop -= scrollRect.top - itemRect.top
          } else if (itemRect.bottom > scrollRect.bottom) {
            scroller.scrollTop += itemRect.bottom - scrollRect.bottom
          }
        }
      }
    }, throttleMs)
  )

  // 无目录就直接返回空
  if (!toc || toc?.length < 1) {
    return <></>
  }

  return (
    <>
      {/* <div className='w-full hidden md:block'>
        <i className='mr-1 fas fa-stream' />{locale.COMMON.TABLE_OF_CONTENTS}
        </div> */}

      <div
        id='toc-wrapper'
        className={`toc-wrapper my-2 ${scrollInParent ? '' : 'overflow-y-auto max-h-[60vh] 2xl:max-h-[calc(100vh-15rem)] overscroll-none'}`}>
        <nav className='h-full text-gray-700 dark:text-gray-300'>
          {toc?.map(tocItem => {
            const id = uuidToId(tocItem.id)
            return (
              <a
                key={id}
                href={`#${id}`}
                onClick={event => {
                  // Reveal a heading nested inside one or more closed toggles
                  // before the browser follows its normal hash link.
                  if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return
                  let parent = document.getElementById(id)?.parentElement
                  while (parent) {
                    if (parent.tagName === 'DETAILS') {
                      // A toggle's own summary is visible without opening it.
                      const summary = Array.from(parent.children).find(child => child.tagName === 'SUMMARY')
                      if (!summary?.contains(document.getElementById(id))) parent.open = true
                    }
                    parent = parent.parentElement
                  }
                }}
                //  notion-table-of-contents-item
                style={{ whiteSpace: 'normal', overflowWrap: 'anywhere' }}
                className={`${activeSection === id ? 'border-green-500 text-green-600 dark:border-green-500 dark:text-green-400 font-bold' : 'border-gray-300 dark:border-gray-700'} border-l pl-4 py-1 block leading-relaxed hover:text-green-500 dark:hover:text-green-400 duration-300 transform font-light
              notion-table-of-contents-item-indent-level-${tocItem.indentLevel} catalog-item `}>
                <span
                  style={{
                    display: 'block',
                    marginLeft: tocItem.indentLevel * 16
                  }}
                  className='min-w-0'>
                  {tocItem.text}
                </span>
              </a>
            )
          })}
        </nav>
      </div>
    </>
  )
}

export default Catalog
