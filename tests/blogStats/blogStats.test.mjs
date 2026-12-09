import test from 'node:test'
import assert from 'node:assert/strict'
import { lastActivity, parseSiteStart, relativeActivity, runningDays } from '../../themes/gitbook/components/blogStats.mjs'

test('validates site start dates without inventing one', () => {
  assert.equal(parseSiteStart(''), null)
  assert.equal(parseSiteStart('2026-02-30'), null)
  assert.equal(parseSiteStart('2026-10-25'), Date.parse('2026-10-24T16:00:00Z'))
})

test('counts completed days from Beijing midnight', () => {
  assert.equal(runningDays('2026-10-25', Date.parse('2026-10-26T16:00:00Z')), 2)
  assert.equal(runningDays('2026-10-25', Date.parse('2026-10-20T00:00:00Z')), null)
  assert.equal(runningDays('', Date.now()), null)
})

test('finds latest valid article edit, falling back to published date', () => {
  const result = lastActivity([{ lastEditedDate: 'invalid' }, { publishDate: 1000 }, { lastEditedDate: 2000 }])
  assert.equal(result, 2000)
  assert.equal(lastActivity([]), null)
})

test('formats relative activity safely', () => {
  const now = Date.parse('2026-12-09T00:00:00Z')
  assert.equal(relativeActivity(null, now), '—')
  assert.equal(relativeActivity(now - 2 * 86400000, now), '2 天前')
  assert.equal(relativeActivity(now + 1000, now), '刚刚')
  assert.equal(relativeActivity(now, null), '—')
})
