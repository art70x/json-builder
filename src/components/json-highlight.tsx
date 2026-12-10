import { useMemo } from 'react'

type TokenType = 'key' | 'string' | 'number' | 'boolean' | 'null' | 'punctuation' | 'whitespace'

interface Token {
  type: TokenType
  value: string
}

/** Beyond this many characters, highlighting would create too many DOM nodes to stay responsive. */
const MAX_HIGHLIGHT_CHARS = 200_000

const WHITESPACE = /\s/
const NUMBER_CHAR = /[-\d.eE+]/

/** Tokenizes one line. JSON strings never contain raw newlines, so lines can be handled alone. */
function tokenizeLine(line: string): Token[] {
  const tokens: Token[] = []
  let index = 0

  while (index < line.length) {
    const char = line.charAt(index)

    if (WHITESPACE.test(char)) {
      const start = index
      while (index < line.length && WHITESPACE.test(line.charAt(index))) index++
      tokens.push({ type: 'whitespace', value: line.slice(start, index) })
      continue
    }

    if (char === '"') {
      const start = index
      index++
      while (index < line.length && line.charAt(index) !== '"') {
        index += line.charAt(index) === '\\' ? 2 : 1
      }
      index = Math.min(index + 1, line.length)

      let lookahead = index
      while (lookahead < line.length && WHITESPACE.test(line.charAt(lookahead))) lookahead++
      tokens.push({
        type: line.charAt(lookahead) === ':' ? 'key' : 'string',
        value: line.slice(start, index),
      })
      continue
    }

    if (char === '-' || (char >= '0' && char <= '9')) {
      const start = index
      while (index < line.length && NUMBER_CHAR.test(line.charAt(index))) index++
      tokens.push({ type: 'number', value: line.slice(start, index) })
      continue
    }

    const literal = ['true', 'false', 'null'].find((word) => line.startsWith(word, index))
    if (literal) {
      tokens.push({ type: literal === 'null' ? 'null' : 'boolean', value: literal })
      index += literal.length
      continue
    }

    tokens.push({ type: 'punctuation', value: char })
    index++
  }

  return tokens
}

const colorMap: Record<TokenType, string> = {
  key: 'text-code-key',
  string: 'text-code-string',
  number: 'text-code-number',
  boolean: 'text-code-boolean',
  null: 'text-code-null',
  punctuation: 'text-code-punctuation',
  whitespace: '',
}

interface JsonHighlightProperties {
  /** Rendered exactly as given: pass pretty or compact text and that is what is shown. */
  json: string
  className?: string
  /** Wrap long lines (used for compact output, which is a single line). Pretty output scrolls instead. */
  wrap?: boolean
}

export function JsonHighlight({ json, className, wrap = false }: JsonHighlightProperties) {
  const plainLines = useMemo(() => json.split('\n'), [json])
  const highlight = json.length <= MAX_HIGHLIGHT_CHARS
  const lines = useMemo<Token[][] | null>(
    () => (highlight ? plainLines.map((line) => tokenizeLine(line)) : null),
    [highlight, plainLines],
  )

  const gutterWidth = String(plainLines.length).length

  return (
    <pre className={className}>
      <code>
        {!highlight && (
          <span className="block pb-2 font-sans text-xs text-muted-foreground/60 italic select-none">
            Syntax highlighting is off for large output.
          </span>
        )}
        {plainLines.map((line, lineIndex) => (
          <span key={lineIndex} className="flex">
            <span
              className="shrink-0 pr-3 text-right font-mono text-xs text-muted-foreground/25 select-none"
              style={{ minWidth: `${gutterWidth + 1.5}ch` }}
              aria-hidden="true"
            >
              {lineIndex + 1}
            </span>

            <span
              className="mr-3 shrink-0 border-l border-border/20 select-none"
              aria-hidden="true"
            />

            <span className={wrap ? 'min-w-0 flex-1 break-all whitespace-pre-wrap' : 'flex-1'}>
              {lines
                ? lines[lineIndex]?.map((token, tokenIndex) => (
                    <span key={tokenIndex} className={colorMap[token.type]}>
                      {token.value}
                    </span>
                  ))
                : line}
            </span>
          </span>
        ))}
      </code>
    </pre>
  )
}
