import test from 'node:test'
import assert from 'node:assert/strict'
import { countBlogArticles } from '../../lib/site/blogArticleCount.mjs'

test('counts only published Post rows whose node_type is 文章', () => {
  assert.equal(countBlogArticles([
    { type: 'Post', status: 'Published', node_type: '文章', slug: 'one' },
    { type: 'Post', status: 'Published', node_type: '文章' },
    { type: 'Post', status: 'Published', node_type: '章节' },
    { type: 'Page', status: 'Published', node_type: '文章' },
    { type: 'Post', status: 'Draft', node_type: '文章' },
    { type: 'Post', status: 'Invisible', node_type: '文章' },
    { type: 'Post', status: 'Published' }, null
  ]), 2)
})

test('distinguishes no articles from unavailable data', () => {
  assert.equal(countBlogArticles([]), 0)
  assert.equal(countBlogArticles(null), null)
})
