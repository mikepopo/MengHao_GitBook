import { withoutHomeMenu } from './homeNavigation.mjs'
import DarkModeButton from '@/components/DarkModeButton'
import { siteConfig } from '@/lib/config'
import { useGlobal } from '@/lib/global'
import { SignInButton, SignedOut, UserButton } from '@clerk/nextjs'
import { useEffect, useRef } from 'react'
import CONFIG from '../config'
import LogoBar from './LogoBar'
import { MenuItemDrop } from './MenuItemDrop'
import SearchInput from './SearchInput'

/**
 * 页头：顶部导航栏 + 菜单
 * @param {} param0
 * @returns
 */
export default function Header(props) {
  const { className, customNav, customMenu } = props
  const headerRef = useRef(null)

  useEffect(() => {
    const header = headerRef.current
    if (!header) return
    const updateHeight = () => {
      document.documentElement.style.setProperty('--gitbook-header-height', `${header.offsetHeight}px`)
    }
    updateHeight()
    const observer = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(updateHeight)
    observer?.observe(header)
    window.addEventListener('resize', updateHeight)
    return () => {
      observer?.disconnect()
      window.removeEventListener('resize', updateHeight)
      document.documentElement.style.removeProperty('--gitbook-header-height')
    }
  }, [])

  const { locale } = useGlobal()

  const defaultLinks = [
    {
      icon: 'fas fa-th',
      name: locale.COMMON.CATEGORY,
      href: '/category',
      show: siteConfig('GITBOOK_MENU_CATEGORY', null, CONFIG)
    },
    {
      icon: 'fas fa-tag',
      name: locale.COMMON.TAGS,
      href: '/tag',
      show: siteConfig('GITBOOK_BOOK_MENU_TAG', null, CONFIG)
    },
    {
      icon: 'fas fa-archive',
      name: locale.NAV.ARCHIVE,
      href: '/archive',
      show: siteConfig('GITBOOK_MENU_ARCHIVE', null, CONFIG)
    },
    {
      icon: 'fas fa-search',
      name: locale.NAV.SEARCH,
      href: '/search',
      show: siteConfig('GITBOOK_MENU_SEARCH', null, CONFIG)
    }
  ]

  let links = defaultLinks.concat(customNav)

  // 如果 开启自定义菜单，则覆盖Page生成的菜单
  if (siteConfig('CUSTOM_MENU')) {
    links = customMenu
  }

  links = withoutHomeMenu(links)

  const enableClerk = process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY

  return (
    <div ref={headerRef} id='top-nav' className={'fixed top-0 w-full z-20 ' + (className || '')}>
      <div className='gitbook-header border-b dark:border-black bg-white dark:bg-hexo-black-gray'>
        <div className='gitbook-header-inner max-w-screen-4xl mx-auto'>
          <div className='gitbook-header-logo'><LogoBar {...props} /></div>
          <nav className='gitbook-header-nav' aria-label='主导航'>
            <ul className='gitbook-header-menu'>
              {links?.map((link, index) => <MenuItemDrop key={link?.href || index} link={link} />)}
            </ul>
          </nav>
          <div className='gitbook-header-actions'>
            {enableClerk && (
              <>
                <SignedOut><SignInButton mode='modal'>
                  <button className='bg-green-500 hover:bg-green-600 text-white rounded-lg px-3 py-2'>
                    {locale.COMMON.SIGN_IN}
                  </button>
                </SignInButton></SignedOut>
                <UserButton />
              </>
            )}
            <SearchInput className='gitbook-header-search flex' />
            <DarkModeButton className='flex text-md items-center h-full' />
          </div>
        </div>
      </div>
    </div>
  )
}
