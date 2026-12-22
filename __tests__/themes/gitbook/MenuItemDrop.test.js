import { fireEvent, render, screen } from '@testing-library/react'
import { MenuItemDrop } from '@/themes/gitbook/components/MenuItemDrop'

jest.mock('next/router', () => ({ useRouter: () => ({ pathname: '/', asPath: '/' }) }))
jest.mock('@/themes/gitbook/components/MenuLink', () => ({ href, children, ...props }) => <a href={href} {...props}>{children}</a>)

test('opens a category by click and closes on Escape or outside click', () => {
  render(<MenuItemDrop link={{ name: '人工智能', show: true, subMenus: [{ title: '深度学习', href: '/dl' }] }} />)
  const button = screen.getByRole('button', { name: '人工智能' })
  expect(button).toHaveAttribute('aria-expanded', 'false')
  fireEvent.click(button)
  expect(button).toHaveAttribute('aria-expanded', 'true')
  expect(screen.getByRole('link', { name: '深度学习' })).toHaveAttribute('href', '/dl')
  fireEvent.keyDown(button, { key: 'Escape' })
  expect(button).toHaveAttribute('aria-expanded', 'false')
  fireEvent.click(button)
  fireEvent.pointerDown(document.body)
  expect(button).toHaveAttribute('aria-expanded', 'false')
})

test('renders a direct category as a link', () => {
  render(<MenuItemDrop link={{ name: '具身智能', show: true, href: '/robot' }} />)
  expect(screen.getByRole('link', { name: '具身智能' })).toHaveAttribute('href', '/robot')
})

test('a click after hover keeps the submenu open', () => {
  window.matchMedia = jest.fn().mockReturnValue({ matches: true })
  render(<MenuItemDrop link={{ name: '人工智能', show: true, subMenus: [{ title: '深度学习', href: '/dl' }] }} />)
  const button = screen.getByRole('button', { name: '人工智能' })
  fireEvent.mouseEnter(button.closest('li'))
  expect(button).toHaveAttribute('aria-expanded', 'true')
  fireEvent.click(button)
  expect(button).toHaveAttribute('aria-expanded', 'true')
  fireEvent.click(button)
  expect(button).toHaveAttribute('aria-expanded', 'false')
})
