import test from 'node:test'
import assert from 'node:assert/strict'
import { withoutHomeMenu } from '../../themes/gitbook/components/homeNavigation.mjs'

test('remove only the redundant home entry without affecting other links', () => {
  const items = [
    { name: '主页', href: '/', show: true },
    { name: '基础工具', href: '/#', subMenus: [{ name: 'Git', href: '/git' }] },
    { name: '主页', href: '/custom' },
    { name: '主页', href: '/', subMenus: [{ name: '子项目' }] },
    { name: '其他', href: '/' }
  ]
  assert.deepEqual(withoutHomeMenu(items), items.slice(1))
  assert.equal(items.length, 5)
})

test('tolerates missing and empty menus', () => {
  assert.equal(withoutHomeMenu(undefined), undefined)
  assert.deepEqual(withoutHomeMenu([]), [])
})
