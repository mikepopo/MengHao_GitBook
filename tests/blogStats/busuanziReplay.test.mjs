import test from 'node:test'
import assert from 'node:assert/strict'
import vm from 'node:vm'
import fs from 'node:fs'

function setup() {
  const nodes = { site_pv: [{ innerHTML: '—' }], site_uv: [{ innerHTML: '—' }], page_pv: [] }
  const calls = []
  const document = { readyState: 'complete', cookie: '', addEventListener() {},
    getElementsByClassName(name) {
      if (name.startsWith('busuanzi_value_')) return nodes[name.slice('busuanzi_value_'.length)] || []
      return []
    } }
  const window = { location: { host: 'example.test', href: 'https://example.test/git' },
    fetch: (url, options) => new Promise(resolve => calls.push({ url, options, resolve })) }
  const sandbox = { window, document, location: window.location, URL, module: { exports: {} }, console }
  vm.runInNewContext(fs.readFileSync(new URL('../../lib/plugins/busuanzi.js', import.meta.url), 'utf8'), sandbox)
  return { nodes, calls, api: sandbox.module.exports }
}
const reply = (call, site_pv, site_uv) => call.resolve({ok: true, json: async () => ({data: {site_pv,site_uv,page_pv: 1}})})

test('replays cached counters for a newly mounted footer without another page view', async () => {
  const { nodes, calls, api } = setup()
  const pending = api.fetch()
  reply(calls[0], 15, 3)
  await pending
  assert.equal(nodes.site_pv[0].innerHTML, 15)
  nodes.site_pv.push({ innerHTML: '—' })
  api.replay()
  assert.equal(nodes.site_pv[1].innerHTML, 15)
  assert.equal(calls.length, 1)
})

test('ignores late older responses and does not claim a new visitor twice', async () => {
  const { nodes, calls, api } = setup()
  const first = api.fetch(), second = api.fetch()
  assert.equal(JSON.parse(calls[0].options.body).isNewUv, true)
  assert.equal(JSON.parse(calls[1].options.body).isNewUv, false)
  reply(calls[1], 22, 4); await second
  reply(calls[0], 21, 4); await first
  assert.equal(nodes.site_pv[0].innerHTML, 22)
})
