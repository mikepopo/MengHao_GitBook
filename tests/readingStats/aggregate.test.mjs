import test from 'node:test'
import assert from 'node:assert/strict'
import { extractCodeBlocks, summarizeReadingArticles } from '../../lib/readingStats/aggregate.mjs'
const entry = value => ({ value })
test('only reachable article code blocks are counted, child pages excluded', () => {
  const map = { block: {
    root: entry({ type: 'page', content: ['col', 'child'] }),
    col: entry({ type: 'column', content: ['a', 'a', 'b'] }),
    a: entry({ type: 'code', properties: { language: [['Python']], title: [['# hi\n'], ['x = 1\n\nprint(x)']] } }),
    b: entry({ type: 'code', properties: { language: [['C++']], title: [['// c\nint n = 2;']] } }),
    child: entry({ type: 'page', content: ['secret'] }),
    secret: entry({ type: 'code', properties: { language: [['Python']], title: [['bad()']] } })
  } }
  const blocks = extractCodeBlocks(map, 'root')
  assert.equal(blocks.length, 2)
  assert.equal(blocks[0].text, '# hi\nx = 1\n\nprint(x)')
  const stats = summarizeReadingArticles([{ title: 'A', href: '/code/2', updatedAt: '2026-12-11', blocks }])
  assert.equal(stats.totalCode, 3)
  assert.equal(stats.recognizedBlocks, 2)
  assert.equal(stats.articlesWithCode, 1)
  assert.deepEqual(stats.languages.map(x => x.code), [2, 1])
})
test('unknown languages are disclosed, not counted as effective code', () => {
  const stats = summarizeReadingArticles([{ title: 'B', blocks: [{ language: null, text: 'unknown text' }] }])
  assert.equal(stats.totalCode, 0)
  assert.equal(stats.unsupportedBlocks, 1)
  assert.equal(stats.articlesWithCode, 0)
})
test('missing root is an error, not a misleading zero', () => assert.throws(() => extractCodeBlocks({block:{}}, 'root')))
test('heatmap buckets current effective lines by Beijing block creation date', () => {
  const blocks = extractCodeBlocks({ block: {
    root: entry({type:'page',content:['one','two','undated']}),
    one: entry({type:'code',created_time:Date.parse('2026-01-01T16:30:00Z'),properties:{language:[['Python']],title:[['# note\na=1\nb=2']]}}),
    two: entry({type:'code',created_time:Date.parse('2026-01-02T01:00:00Z'),properties:{language:[['Python']],title:[['print(1)']]}}),
    undated: entry({type:'code',properties:{language:[['Python']],title:[['print(2)']]}})
  } },'root')
  const stats = summarizeReadingArticles([{title:'A', blocks}])
  assert.equal(stats.totalCode,4)
  assert.equal(stats.byDay['2026-01-02'],3)
  assert.equal(stats.undatedLines,1)
})
