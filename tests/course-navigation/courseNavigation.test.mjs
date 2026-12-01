import test from 'node:test'
import assert from 'node:assert/strict'
import { buildCourseNavigation } from '../../themes/gitbook/components/courseNavigation.mjs'

test('keeps chapter pages clickable and groups their articles', () => {
  const section = { title: '第一章', chapter: '第一章', node_type: '章节', href: '/python/1' }
  const article = { title: '变量', chapter: '第一章', node_type: '文章', href: '/python/var' }
  const independent = { title: '旧文章', href: '/python/old' }
  const result = buildCourseNavigation([article, section, independent])
  assert.equal(result.chapters[0].page, section)
  assert.deepEqual(result.chapters[0].items, [article])
  assert.deepEqual(result.ungrouped, [independent])
})
test('supports chapter text without a chapter page and avoids dropping duplicates', () => {
  const first = { chapter: '第一章', node_type: '章节' }
  const duplicate = { chapter: '第一章', node_type: '章节' }
  const orphan = { chapter: '第二章', node_type: '文章' }
  const result = buildCourseNavigation([first, duplicate, orphan])
  assert.deepEqual(result.chapters.map(group => group.name), ['第一章', '第二章'])
  assert.deepEqual(result.chapters[0].items, [duplicate])
  assert.deepEqual(result.chapters[1].items, [orphan])
})
test('ignores blank chapter labels and does not alter original data', () => {
  const posts = [{ title: 'A', chapter: '   ' }, { title: 'B', chapter: null }]
  assert.deepEqual(buildCourseNavigation(posts), { chapters: [], ungrouped: posts })
  assert.equal(posts[0].chapter, '   ')
})
