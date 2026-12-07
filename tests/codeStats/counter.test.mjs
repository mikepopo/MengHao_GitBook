import test from 'node:test'
import assert from 'node:assert/strict'
import { countFile } from '../../lib/codeStats/counter.js'
import { detectLanguage } from '../../lib/codeStats/languages.js'

const c = (src, lang) => countFile(src, lang)

test('python sample from Code repo', () => {
  const src = `# 这是一个示例 Python 脚本。

# 按 Shift+F10 执行或将其替换为您的代码。
# 按 双击 Shift 在所有地方搜索类、文件、工具窗口、操作和设置。


def print_hi(name):
    # 在下面的代码行中使用断点来调试脚本。
    print(f'Hi, {name}')  # 按 Ctrl+F8 切换断点。


# 按装订区域中的绿色按钮以运行脚本。
if __name__ == '__main__':
    print_hi('PyCharm')

# 访问 https://www.jetbrains.com/help/pycharm/ 获取 PyCharm 帮助
`
  assert.deepEqual(c(src, 'python'), {
    total: 16,
    code: 4,
    comment: 6,
    blank: 6
  })
})

test('python docstrings vs code strings', () => {
  const src = [
    'def f():',
    '    """Doc',
    '    # not a comment marker',
    '    """',
    '    x = """a',
    'b"""',
    '    y = (',
    '        """inside parens"""',
    '    )',
    "    s = '# hash'",
    '    return x'
  ].join('\n')
  assert.deepEqual(c(src, 'python'), {
    total: 11,
    code: 8,
    comment: 3,
    blank: 0
  })
})

test('c/c++ comments, strings, raw strings, digit separators', () => {
  const src = [
    '#include <stdio.h>',
    '/* block',
    '   comment */',
    "int a = 1'000; // sep",
    'const char* s = "/* not comment */";',
    'auto r = R"x(',
    '// inside raw',
    ')x";',
    "char q = '\\'';",
    '   ',
    'int b; /* tail */',
    '/* a */ /* b */'
  ].join('\r\n')
  assert.deepEqual(c(src, 'cpp'), { total: 12, code: 8, comment: 3, blank: 1 })
})

test('sql', () => {
  const src = [
    '-- header',
    "SELECT 'a -- b', 'it''s'",
    'FROM t /* x */',
    '/*',
    'multi',
    '*/',
    '',
    'WHERE x = 1;'
  ].join('\n')
  assert.deepEqual(c(src, 'sql'), { total: 8, code: 3, comment: 4, blank: 1 })
})

test('notebook', () => {
  const nb = JSON.stringify({
    cells: [
      { cell_type: 'markdown', source: ['# Title\n', '\n', 'text'] },
      { cell_type: 'code', source: ['import os\n', '# c\n', '\n', 'print(1)'] }
    ]
  })
  assert.deepEqual(c(nb, 'notebook'), {
    total: 7,
    code: 2,
    comment: 3,
    blank: 2
  })
})

test('language detection', () => {
  assert.equal(detectLanguage('Python/a.py'), 'python')
  assert.equal(detectLanguage('C/main.c'), 'c')
  assert.equal(detectLanguage('C++/x.CPP'), 'cpp')
  assert.equal(detectLanguage('C/x.h'), 'header')
  assert.equal(detectLanguage('SQL/q.sql'), 'sql')
  assert.equal(detectLanguage('README.md'), null)
  assert.equal(detectLanguage('.gitignore'), null)
})

test('summarize counts effective lines by language', async () => {
  const { summarize } = await import('../../lib/codeStats/github.js')
  const s = summarize([
    { language: 'python', code: 4 },
    { language: 'c', code: 10 },
    { language: 'header', code: 3 },
    { language: 'python', code: 20 }
  ])
  assert.deepEqual(s.totals, { code: 37, languages: 3 })
  assert.deepEqual(s.languages.map(x => [x.key, x.code]), [['python', 24], ['c', 10], ['header', 3]])
  assert.deepEqual(summarize([]).totals, { code: 0, languages: 0 })
})

test('weekly commit activity uses China time and Monday weeks', async () => {
  const { buildWeeklyActivity } = await import('../../lib/codeStats/github.js')
  // 2026-12-07 是周一
  const now = new Date('2026-12-07T14:00:00Z')
  const weeks = buildWeeklyActivity(
    [
      '2026-12-07T01:00:00Z', // 本周
      '2026-12-06T17:00:00Z', // 北京时间 12-07 01:00，本周
      '2026-12-06T15:00:00Z', // 北京时间 12-06 23:00，上周
      '2026-12-02T12:01:41Z', // 上周
      '2025-01-01T00:00:00Z', // 超出范围
      'invalid'
    ],
    now,
    12
  )
  assert.equal(weeks.length, 12)
  assert.deepEqual(weeks.at(-1), { label: '12/7', commits: 2 })
  assert.deepEqual(weeks.at(-2), { label: '11/30', commits: 2 })
  assert.equal(
    weeks.reduce((n, w) => n + w.commits, 0),
    4
  )
})

test('ignored paths', async () => {
  const { shouldIgnorePath } = await import('../../lib/codeStats/github.js')
  assert.equal(shouldIgnorePath('Python/venv/lib/x.py'), true)
  assert.equal(shouldIgnorePath('C++/cmake-build-debug/a.cpp'), true)
  assert.equal(shouldIgnorePath('Python/app/main.py'), false)
  assert.equal(shouldIgnorePath('web/app.min.js'), true)
})


test('annual activity aligns weeks, uses Beijing dates and leaves future dates empty', async () => {
  const { buildAnnualActivity } = await import('../../lib/codeStats/github.js')
  const annual = buildAnnualActivity(['2026-12-06T17:00:00Z', '2026-12-06T15:00:00Z', '2025-12-31T15:59:59Z'], new Date('2026-12-07T14:00:00Z'))
  const days = annual.weeks.flat().filter(Boolean)
  assert.equal(annual.year, 2026)
  assert.equal(days.length, 365)
  assert.equal(annual.weeks[0][0], null)
  assert.deepEqual(days.find(x => x.date === '2026-12-07'), { date: '2026-12-07', commits: 1, future: false })
  assert.deepEqual(days.find(x => x.date === '2026-12-06'), { date: '2026-12-06', commits: 1, future: false })
  assert.deepEqual(days.find(x => x.date === '2026-12-08'), { date: '2026-12-08', commits: null, future: true })
  assert.equal(annual.total, 2)
  assert.equal(annual.activeDays, 2)
  const leap = buildAnnualActivity([], new Date('2024-03-01T00:00:00Z'))
  assert.equal(leap.weeks.flat().filter(Boolean).length, 366)
  const partial = buildAnnualActivity(['2026-12-06T17:00:00Z'], new Date('2026-12-07T14:00:00Z'), false)
  assert.equal(partial.weeks.flat().filter(Boolean).find(x => x.date === '2026-12-06').commits, null)
  assert.equal(partial.total, 1)
})
