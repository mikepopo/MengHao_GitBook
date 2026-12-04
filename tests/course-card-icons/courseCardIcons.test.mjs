import test from 'node:test'
import assert from 'node:assert/strict'
import { getCourseCardIcons } from '../../themes/gitbook/components/courseCardIcons.mjs'

test('configured image then page icon then title', () => {
  const icons = getCourseCardIcons({ title: '点云配准', icon: 'https://app.notion.com/image/example', pageIcon: 'https://example.org/page.png' })
  assert.deepEqual(icons, [
    { kind: 'image', value: 'https://app.notion.com/image/example' },
    { kind: 'image', value: 'https://example.org/page.png' },
    { kind: 'text', value: '点云' }
  ])
})
test('page emoji works without a configured icon', () => {
  assert.deepEqual(getCourseCardIcons({ title: 'Python', pageIcon: '🐍' }), [
    { kind: 'text', value: '🐍' }, { kind: 'text', value: 'Py' }
  ])
})
test('supports Font Awesome and removes internal Notion URIs', () => {
  assert.deepEqual(getCourseCardIcons({ title: 'Git', icon: 'fas fa-tools', pageIcon: 'notion://custom_emoji/a/b' }), [
    { kind: 'font', value: 'fas fa-tools' }, { kind: 'text', value: 'Gi' }
  ])
})
test('deduplicates equal images and handles absent values', () => {
  assert.equal(getCourseCardIcons({ icon: 'https://example.org/a', pageIcon: 'https://example.org/a' }).length, 2)
  assert.deepEqual(getCourseCardIcons({}), [{ kind: 'text', value: '📘' }])
})
