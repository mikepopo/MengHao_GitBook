import MenuLink from './MenuLink'
import { useRouter } from 'next/router'
import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import MenuIcon from './MenuIcon'

export const MenuItemDrop = ({ link }) => {
  const [show, changeShow] = useState(false)
  const [pinned, setPinned] = useState(false)
  const [alignRight, setAlignRight] = useState(false)
  const menuRef = useRef(null)
  const itemRef = useRef(null)
  const router = useRouter()
  const hasSubMenu = link?.subMenus?.length > 0

  useEffect(() => { changeShow(false); setPinned(false) }, [router.asPath])
  useEffect(() => {
    if (!show) return
    const closeOutside = event => {
      if (!itemRef.current?.contains(event.target)) { changeShow(false); setPinned(false) }
    }
    document.addEventListener('pointerdown', closeOutside)
    return () => document.removeEventListener('pointerdown', closeOutside)
  }, [show])
  useLayoutEffect(() => {
    if (!show || !menuRef.current) return
    const rect = menuRef.current.getBoundingClientRect()
    if (rect.right > window.innerWidth - 8) setAlignRight(true)
    else if (rect.left < 8) setAlignRight(false)
  }, [show, alignRight])

  if (!link || !link.show) return null
  const selected = router.pathname === link.href || router.asPath === link.href
  const itemClass = 'gitbook-nav-control dark:text-gray-300 ' +
    (selected ? 'text-green-600 dark:text-green-400' : 'hover:text-green-600')

  return (
    <li ref={itemRef} className='gitbook-nav-item list-none font-semibold'
      onMouseEnter={() => { if (hasSubMenu && window.matchMedia('(hover: hover)').matches) changeShow(true) }}
      onMouseLeave={() => { if (hasSubMenu && !pinned && window.matchMedia('(hover: hover)').matches) changeShow(false) }}
      onBlur={event => { if (!event.currentTarget.contains(event.relatedTarget)) { changeShow(false); setPinned(false) } }}
      onKeyDown={event => { if (event.key === 'Escape') { changeShow(false); setPinned(false); event.currentTarget.querySelector('button')?.focus() } }}>
      {hasSubMenu ? (
        <>
          <button type='button' className={itemClass} aria-expanded={show} aria-haspopup='true'
            onClick={() => { changeShow(!pinned); setPinned(!pinned) }}>
            <MenuIcon item={link} />{link?.name}
            <i aria-hidden='true' className={`ml-2 fas fa-chevron-down transition-transform ${show ? 'rotate-180' : ''}`} />
          </button>
          <ul ref={menuRef} hidden={!show} style={{ left: alignRight ? 'auto' : 0, right: alignRight ? 0 : 'auto' }}
            className='gitbook-nav-submenu border border-gray-100 bg-white dark:bg-black dark:border-gray-800 shadow-lg'>
            {link.subMenus.map((sLink, index) => (
              <li key={sLink.href || index} className='text-gray-700 dark:text-gray-200 hover:bg-gray-50 dark:hover:bg-gray-900 border-b dark:border-gray-800 last:border-b-0'>
                <MenuLink href={sLink.href} target={sLink.target || link?.target} onClick={() => { changeShow(false); setPinned(false) }}>
                  <span className='gitbook-nav-submenu-link'><MenuIcon item={sLink} />{sLink.title || sLink.name}</span>
                </MenuLink>
              </li>
            ))}
          </ul>
        </>
      ) : (
        <MenuLink href={link?.href} target={link?.target} className={itemClass}>
          <MenuIcon item={link} />{link?.name}
        </MenuLink>
      )}
    </li>
  )
}
