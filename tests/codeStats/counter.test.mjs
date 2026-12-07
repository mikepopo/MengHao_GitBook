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

test('summarize groups by top-level folder and language', async () => {
  const { summarize } = await import('../../lib/codeStats/github.js')
  const f = (path, language, code) => ({
    path,
    language,
    code,
    total: code + 2,
    comment: 1,
    blank: 1
  })
  const s = summarize([
    f('main.py', 'python', 4),
    f('C/a.c', 'c', 10),
    f('C/lib/b.h', 'header', 3),
    f('Python/x.py', 'python', 20)
  ])
  assert.equal(s.totals.code, 37)
  assert.equal(s.totals.files, 4)
  assert.deepEqual(
    s.folders.map(x => [x.name, x.code, x.fileCount]),
    [
      ['Python', 20, 1],
      ['C', 13, 2],
      ['', 4, 1]
    ]
  )
  assert.deepEqual(
    s.languages.map(x => [x.key, x.code, x.files]),
    [
      ['python', 24, 2],
      ['c', 10, 1],
      ['header', 3, 1]
    ]
  )
})

test('ignored paths', async () => {
  const { shouldIgnorePath } = await import('../../lib/codeStats/github.js')
  assert.equal(shouldIgnorePath('Python/venv/lib/x.py'), true)
  assert.equal(shouldIgnorePath('C++/cmake-build-debug/a.cpp'), true)
  assert.equal(shouldIgnorePath('Python/app/main.py'), false)
  assert.equal(shouldIgnorePath('web/app.min.js'), true)
})
