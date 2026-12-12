import test from 'node:test'
import assert from 'node:assert/strict'
import { createBlogInfoClient } from '../../lib/site/blogInfoClient.mjs'

test('shares in-flight requests and notifies both footers', async () => {
  let release, calls = 0
  const request = () => { calls++; return new Promise(resolve => { release = resolve }) }
  const client = createBlogInfoClient(request, () => 10000)
  const a = [], b = []
  const un = client.subscribe(x => a.push(x))
  client.subscribe(x => b.push(x))
  const first = client.refresh(), second = client.refresh()
  assert.equal(first, second)
  await Promise.resolve()
  assert.equal(calls, 1)
  release({ ok: true, json: async () => ({ articleCount: 36, lastActivity: 1700000000000 }) })
  await first
  assert.deepEqual(a, [{ articleCount: 36, lastActivity: 1700000000000 }])
  assert.deepEqual(b, a)
  un()
  await client.refresh()
  assert.equal(calls, 1)
})

test('retains last successful data on server errors or invalid payloads', async () => {
  let time = 2000, count = 0
  const client = createBlogInfoClient(async () => {
    count++
    if (count === 1) return { ok: true, json: async () => ({ articleCount: 0, lastActivity: null }) }
    if (count === 2) return { ok: false, status: 503 }
    return { ok: true, json: async () => ({ articleCount: 'wrong', lastActivity: null }) }
  }, () => time)
  assert.deepEqual(await client.refresh(), { articleCount: 0, lastActivity: null })
  time += 1001
  assert.deepEqual(await client.refresh(), { articleCount: 0, lastActivity: null })
  time += 1001
  assert.deepEqual(await client.refresh(), { articleCount: 0, lastActivity: null })
})
