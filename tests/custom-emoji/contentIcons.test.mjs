import test from 'node:test'
import assert from 'node:assert/strict'
import { resolveContentPageCustomEmoji, resolveMenuCustomEmoji, resolveCourseHeadingEmoji } from '../../lib/db/notion/resolveMenuCustomEmoji.mjs'

const id = '42c04c88-3fd0-814e-9473-007a3749fdb3'
const ref = `notion://custom_emoji/b4e04c88-3fd0-818f-89fd-0003c460d0d9/${id}?t=page`
const url = 'https://example.com/custom.png'
const map = { custom_emoji: { [id]: { value: { value: { url } } } } }

test('resolves published and invisible content and deduplicates emoji lookups', async () => {
  const calls = []
  const pages = [
    { id: 'course', type: 'Page', status: 'Published', pageIcon: ref, lastEditedDate: 42 },
    { id: 'article', type: 'Post', status: 'Published', pageIcon: ref },
    { id: 'invisible', type: 'Post', status: 'Invisible', pageIcon: ref },
    { id: 'draft', type: 'Post', status: 'Draft', pageIcon: ref },
    { id: 'menu', type: 'Menu', status: 'Published', pageIcon: ref },
    { id: 'emoji', type: 'Post', status: 'Published', pageIcon: '🐍' },
    { id: 'image', type: 'Post', status: 'Published', pageIcon: url }
  ]
  const fetchPage = async (...args) => { calls.push(args); return map }
  await resolveContentPageCustomEmoji(pages, {}, fetchPage)
  assert.deepEqual(pages.map(page => page.pageIcon), [url, url, url, ref, ref, '🐍', url])
  assert.equal(calls.length, 1)
  assert.equal(calls[0][2].cacheVersion, 42)
  await resolveMenuCustomEmoji(pages, map, fetchPage)
  assert.equal(pages[4].pageIcon, url)
  const course = { pageIcon: ref }
  await resolveCourseHeadingEmoji([course], map, fetchPage)
  assert.equal(course.pageIcon, url)
  assert.equal(calls.length, 1)
})

test('does not render an unresolved or unsafe custom emoji URL', async () => {
  const page = { id: 'unsafe', type: 'Page', status: 'Published', pageIcon: ref }
  await resolveContentPageCustomEmoji([page], { custom_emoji: { [id]: { url: 'javascript:bad' } } }, async () => ({}))
  assert.equal(page.pageIcon, '')
})

test('retains a menu explicit icon override', async () => {
  const menu = { id: 'menu', type: 'Menu', status: 'Published', icon: 'fas fa-tools', pageIcon: ref }
  await resolveMenuCustomEmoji([menu], {}, async () => { throw new Error('should not fetch') })
  assert.equal(menu.pageIcon, '')
})
