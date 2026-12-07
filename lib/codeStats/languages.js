/**
 * 代码统计支持的语言。
 * 新增语言时只需在这里补充扩展名与注释/字符串规则。
 */
const C_STYLE = {
  lineComments: ['//'],
  blockComments: [['/*', '*/']],
  quotes: ['"', "'"],
  escape: '\\',
  multilineQuotes: []
}

export const LANGUAGES = {
  python: {
    name: 'Python',
    color: '#3572A5',
    extensions: ['py', 'pyw', 'pyi'],
    lineComments: ['#'],
    blockComments: [],
    quotes: ['"', "'"],
    escape: '\\',
    python: true
  },
  c: {
    name: 'C',
    color: '#555555',
    extensions: ['c'],
    ...C_STYLE,
    cDigitSeparators: true
  },
  cpp: {
    name: 'C++',
    color: '#f34b7d',
    extensions: ['cpp', 'cc', 'cxx', 'c++', 'hpp', 'hh', 'hxx', 'ipp', 'tpp'],
    ...C_STYLE,
    cDigitSeparators: true,
    cppRawStrings: true
  },
  header: {
    name: 'C/C++ 头文件',
    color: '#8a8a8a',
    extensions: ['h'],
    ...C_STYLE,
    cDigitSeparators: true,
    cppRawStrings: true
  },
  sql: {
    name: 'SQL',
    color: '#e38c00',
    extensions: ['sql'],
    lineComments: ['--'],
    blockComments: [['/*', '*/']],
    quotes: ["'", '"', '`'],
    escape: null,
    multilineQuotes: ["'", '"', '`']
  },
  javascript: {
    name: 'JavaScript',
    color: '#f1e05a',
    extensions: ['js', 'mjs', 'cjs', 'jsx'],
    ...C_STYLE,
    quotes: ['"', "'", '`'],
    multilineQuotes: ['`']
  },
  typescript: {
    name: 'TypeScript',
    color: '#3178c6',
    extensions: ['ts', 'mts', 'cts', 'tsx'],
    ...C_STYLE,
    quotes: ['"', "'", '`'],
    multilineQuotes: ['`']
  },
  java: { name: 'Java', color: '#b07219', extensions: ['java'], ...C_STYLE },
  csharp: { name: 'C#', color: '#178600', extensions: ['cs'], ...C_STYLE },
  go: {
    name: 'Go',
    color: '#00ADD8',
    extensions: ['go'],
    ...C_STYLE,
    quotes: ['"', "'", '`'],
    multilineQuotes: ['`'],
    noEscapeQuotes: ['`']
  },
  rust: {
    name: 'Rust',
    color: '#dea584',
    extensions: ['rs'],
    ...C_STYLE,
    quotes: ['"'],
    multilineQuotes: ['"'],
    nestedBlockComments: true
  },
  kotlin: {
    name: 'Kotlin',
    color: '#A97BFF',
    extensions: ['kt', 'kts'],
    ...C_STYLE,
    nestedBlockComments: true
  },
  swift: {
    name: 'Swift',
    color: '#F05138',
    extensions: ['swift'],
    ...C_STYLE,
    quotes: ['"'],
    nestedBlockComments: true
  },
  shell: {
    name: 'Shell',
    color: '#89e051',
    extensions: ['sh', 'bash', 'zsh'],
    lineComments: ['#'],
    blockComments: [],
    quotes: ['"', "'"],
    escape: '\\',
    multilineQuotes: ['"', "'"],
    noEscapeQuotes: ["'"],
    hashNeedsWordStart: true
  },
  r: {
    name: 'R',
    color: '#198CE7',
    extensions: ['r'],
    lineComments: ['#'],
    blockComments: [],
    quotes: ['"', "'"],
    escape: '\\',
    multilineQuotes: ['"', "'"]
  },
  css: {
    name: 'CSS',
    color: '#663399',
    extensions: ['css'],
    lineComments: [],
    blockComments: [['/*', '*/']],
    quotes: ['"', "'"],
    escape: '\\'
  },
  scss: {
    name: 'SCSS/Less',
    color: '#c6538c',
    extensions: ['scss', 'less'],
    lineComments: ['//'],
    blockComments: [['/*', '*/']],
    quotes: ['"', "'"],
    escape: '\\'
  },
  html: {
    name: 'HTML',
    color: '#e34c26',
    extensions: ['html', 'htm'],
    lineComments: [],
    blockComments: [['<!--', '-->']],
    quotes: [],
    escape: null
  }
}

/** Jupyter Notebook 只统计代码单元格，按 Python 规则计数 */
export const NOTEBOOK_LANGUAGE = {
  key: 'notebook',
  name: 'Jupyter Notebook',
  color: '#DA5B0B'
}

const EXTENSION_MAP = {}
Object.entries(LANGUAGES).forEach(([key, lang]) => {
  lang.key = key
  lang.extensions.forEach(ext => {
    EXTENSION_MAP[ext] = key
  })
})

export function getExtension(path) {
  const base = String(path || '')
    .split('/')
    .pop()
  const dot = base.lastIndexOf('.')
  if (dot <= 0) return ''
  return base.slice(dot + 1).toLowerCase()
}

/** 根据文件路径识别语言，返回语言 key；不是代码文件时返回 null */
export function detectLanguage(path) {
  const ext = getExtension(path)
  if (ext === 'ipynb') return NOTEBOOK_LANGUAGE.key
  return EXTENSION_MAP[ext] || null
}

export function getLanguageMeta(key) {
  if (key === NOTEBOOK_LANGUAGE.key) return NOTEBOOK_LANGUAGE
  const lang = LANGUAGES[key]
  return lang ? { key, name: lang.name, color: lang.color } : null
}
