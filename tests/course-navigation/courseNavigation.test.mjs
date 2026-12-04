import test from 'node:test'
import assert from 'node:assert/strict'
import { buildCourseNavigation } from '../../themes/gitbook/components/courseNavigation.mjs'

test('groups articles under an actual chapter even when listed before the chapter', () => {
  const section = { title: '第一章', chapter: '第一章', node_type: '章节', href: '/python/1' }
  const article = { title: '变量', chapter: '第一章', node_type: '文章', href: '/python/var' }
  const independent = { title: '旧文章', node_type: '文章', href: '/python/old' }
  const result = buildCourseNavigation([article, section, independent])
  assert.equal(result.chapters[0].page, section)
  assert.deepEqual(result.chapters[0].items, [article])
  assert.deepEqual(result.ungrouped, [independent])
  assert.deepEqual(result.entries.map(entry => entry.type), ['chapter', 'article'])
})
test('shows articles directly if the chapter is blank or no longer exists', () => {
  const orphan = { title: 'UR&R', chapter: '已删除章节', node_type: '文章' }
  const blank = { title: '新文章', chapter: '', node_type: '文章' }
  const result = buildCourseNavigation([orphan, blank])
  assert.deepEqual(result.chapters, [])
  assert.deepEqual(result.ungrouped, [orphan, blank])
  assert.deepEqual(result.entries.map(entry => entry.post), [orphan, blank])
})
test('preserves order of mixed independent articles and chapters', () => {
  const before = { title: '直接文章1', node_type: '文章' }
  const first = { title: '第一章', chapter: '第一章', node_type: '章节' }
  const child = { title: '子文章', chapter: '第一章', node_type: '文章' }
  const middle = { title: '直接文章2', chapter: ' ', node_type: '文章' }
  const second = { title: '第二章', chapter: '第二章', node_type: '章节' }
  const duplicate = { title: '重复章节', chapter: '第一章', node_type: '章节' }
  const posts = [before, first, child, middle, second, duplicate]
  const result = buildCourseNavigation(posts)
  assert.deepEqual(result.entries.map(entry => entry.post?.title || entry.chapter?.name), ['直接文章1', '第一章', '直接文章2', '第二章'])
  assert.deepEqual(result.chapters[0].items, [child, duplicate])
  assert.equal(posts[3].chapter, ' ')
})
