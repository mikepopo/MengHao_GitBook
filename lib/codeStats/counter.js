import { LANGUAGES, NOTEBOOK_LANGUAGE } from './languages.js'

const IDENT_CHAR = /[A-Za-z0-9_]/
const PY_STRING_START = /^([rRbBuUfF]{1,2})?("""|'''|"|')/
const CPP_RAW_STRING_START = /^(?:u8|u|U|L)?R"([^()\\\s"]{0,16})\(/

function normalizeLines(text) {
  let source = String(text ?? '')
  if (source.charCodeAt(0) === 0xfeff) source = source.slice(1)
  source = source.replace(/\r\n?/g, '\n')
  if (source === '') return []
  const lines = source.split('\n')
  if (lines[lines.length - 1] === '') lines.pop()
  return lines
}

function isCppDigitSeparator(line, i) {
  // 1'000'000、0xFF'FF 中的单引号是数字分隔符，不是字符常量
  let j = i - 1
  while (j >= 0 && /[0-9A-Za-z_']/.test(line[j])) j--
  const token = line.slice(j + 1, i)
  return token.length > 0 && /^[0-9]/.test(token)
}

/**
 * 统计一段源码的空行、注释行与有效代码行。
 * - 有效代码行：包含注释以外任意代码字符的行（字符串内容算代码）
 * - 注释行：只有注释（Python 文档字符串也算注释）
 * - 空行：只有空白字符
 */
export function countSource(text, spec) {
  const lines = normalizeLines(text)
  const result = { total: lines.length, code: 0, comment: 0, blank: 0 }
  if (!spec) return result

  const lineComments = spec.lineComments || []
  const blockComments = spec.blockComments || []
  const quotes = spec.quotes || []
  const multilineQuotes = spec.multilineQuotes || []
  const noEscapeQuotes = spec.noEscapeQuotes || []

  // mode: code | block | string
  let mode = 'code'
  let blockEnd = ''
  let blockStart = ''
  let blockDepth = 0
  let stringEnd = ''
  let stringEscape = null
  let stringMultiline = false
  let stringIsDoc = false
  // Python 语句状态，用于识别独立的文档字符串
  let bracketDepth = 0
  let continuation = false

  for (const line of lines) {
    let hasCode = false
    let hasComment = false
    const statementStart = spec.python && bracketDepth === 0 && !continuation
    let i = 0
    const len = line.length

    while (i < len) {
      const ch = line[i]

      if (mode === 'block') {
        if (spec.nestedBlockComments && line.startsWith(blockStart, i)) {
          blockDepth++
          i += blockStart.length
          hasComment = true
          continue
        }
        if (line.startsWith(blockEnd, i)) {
          i += blockEnd.length
          hasComment = true
          blockDepth--
          if (blockDepth <= 0) mode = 'code'
          continue
        }
        if (!/\s/.test(ch)) hasComment = true
        i++
        continue
      }

      if (mode === 'string') {
        if (stringIsDoc) {
          if (!/\s/.test(ch)) hasComment = true
        } else {
          hasCode = true
        }
        if (stringEscape && ch === stringEscape) {
          i += 2
          continue
        }
        if (line.startsWith(stringEnd, i)) {
          i += stringEnd.length
          mode = 'code'
          continue
        }
        i++
        continue
      }

      // mode === 'code'
      if (/\s/.test(ch)) {
        i++
        continue
      }

      const lineComment = lineComments.find(token => line.startsWith(token, i))
      if (
        lineComment &&
        !(spec.hashNeedsWordStart && i > 0 && !/\s|;|\||&|\(/.test(line[i - 1]))
      ) {
        hasComment = true
        break
      }

      const block = blockComments.find(([start]) => line.startsWith(start, i))
      if (block) {
        mode = 'block'
        blockStart = block[0]
        blockEnd = block[1]
        blockDepth = 1
        hasComment = true
        i += block[0].length
        continue
      }

      if (spec.cppRawStrings && (i === 0 || !IDENT_CHAR.test(line[i - 1]))) {
        const raw = CPP_RAW_STRING_START.exec(line.slice(i))
        if (raw) {
          mode = 'string'
          stringEnd = `)${raw[1]}"`
          stringEscape = null
          stringMultiline = true
          stringIsDoc = false
          hasCode = true
          i += raw[0].length
          continue
        }
      }

      if (spec.python && (i === 0 || !IDENT_CHAR.test(line[i - 1]))) {
        const py = PY_STRING_START.exec(line.slice(i))
        if (py) {
          const delimiter = py[2]
          const triple = delimiter.length === 3
          mode = 'string'
          stringEnd = delimiter
          stringEscape = '\\'
          stringMultiline = triple
          // 语句开头、无前缀（或 r 前缀）的三引号字符串视为文档字符串
          stringIsDoc =
            triple &&
            statementStart &&
            !hasCode &&
            (!py[1] || /^[rRuU]$/.test(py[1]))
          if (!stringIsDoc) hasCode = true
          else hasComment = true
          i += py[0].length
          continue
        }
      }

      if (!spec.python && quotes.includes(ch)) {
        if (
          ch === "'" &&
          spec.cDigitSeparators &&
          isCppDigitSeparator(line, i)
        ) {
          hasCode = true
          i++
          continue
        }
        mode = 'string'
        stringEnd = ch
        stringEscape = noEscapeQuotes.includes(ch) ? null : spec.escape
        stringMultiline = multilineQuotes.includes(ch)
        stringIsDoc = false
        hasCode = true
        i++
        continue
      }

      if (spec.python) {
        if ('([{'.includes(ch)) bracketDepth++
        else if (')]}'.includes(ch))
          bracketDepth = Math.max(0, bracketDepth - 1)
      }
      hasCode = true
      i++
    }

    // 行尾处理
    const endsWithBackslash = /\\$/.test(line)
    if (mode === 'string' && !stringMultiline && !endsWithBackslash) {
      // 未闭合的单行字符串：在行尾结束，避免把后续文件全部误判
      mode = 'code'
    }
    if (spec.python) {
      continuation = mode === 'code' && endsWithBackslash
    }
    // 文档字符串结束后同一行又出现代码，例如 """x""".strip()
    if (stringIsDoc && mode === 'code' && hasCode) stringIsDoc = false

    if (hasCode) result.code++
    else if (hasComment) result.comment++
    else result.blank++
  }

  return result
}

/** 统计 Jupyter Notebook：只计算代码单元格，Markdown 单元格计为注释 */
export function countNotebook(text) {
  const result = { total: 0, code: 0, comment: 0, blank: 0 }
  const notebook = JSON.parse(text)
  const cells = Array.isArray(notebook?.cells) ? notebook.cells : []
  for (const cell of cells) {
    const source = Array.isArray(cell?.source)
      ? cell.source.join('')
      : String(cell?.source ?? '')
    if (cell?.cell_type === 'code') {
      const counted = countSource(source, LANGUAGES.python)
      result.total += counted.total
      result.code += counted.code
      result.comment += counted.comment
      result.blank += counted.blank
    } else if (cell?.cell_type === 'markdown') {
      const lines = normalizeLines(source)
      result.total += lines.length
      lines.forEach(line => {
        if (line.trim()) result.comment++
        else result.blank++
      })
    }
  }
  return result
}

export function countFile(text, languageKey) {
  if (languageKey === NOTEBOOK_LANGUAGE.key) return countNotebook(text)
  return countSource(text, LANGUAGES[languageKey])
}
