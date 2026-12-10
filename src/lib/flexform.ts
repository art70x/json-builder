import {
  DEFAULT_VALUE,
  type FlexFormState,
  type FlexObject,
  type Property,
  type PropertyType,
} from '@/types/flexform'

// ─── Ids ─────────────────────────────────────────────────────────────────────

export function generateId(): string {
  if (typeof crypto !== 'undefined' && 'randomUUID' in crypto) return crypto.randomUUID()
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`
}

export function pluralize(count: number, noun: string, plural = `${noun}s`): string {
  return `${count} ${count === 1 ? noun : plural}`
}

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

// ─── Numbers ─────────────────────────────────────────────────────────────────

const NUMBER_PATTERN = /^[+-]?(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?$/i

/** Strict decimal parser: rejects `0x10`, `Infinity`, `1e999`, `12px` and the empty string. */
export function parseNumber(text: string): number | null {
  const trimmed = text.trim()
  if (!NUMBER_PATTERN.test(trimmed)) return null
  const parsed = Number(trimmed)
  return Number.isFinite(parsed) ? parsed : null
}

// ─── Arrays: strings and numbers only ────────────────────────────────────────

export type ArrayItem = string | number

type ParseResult<T> = { ok: true; value: T } | { ok: false; error: string }

const ARRAY_SHAPE_HINT = 'Use a list like ["a", "b", 2]'
const ARRAY_ITEM_TYPE_ERROR = 'Array items must be strings or numbers'

const ESCAPES: Record<string, string> = {
  n: '\n',
  t: '\t',
  r: '\r',
  b: '\b',
  f: '\f',
}

/** Reads a quoted string starting at `start` (single or double quotes). */
function readQuoted(text: string, start: number): { value: string; end: number } | null {
  const quote = text.charAt(start)
  let value = ''
  let index = start + 1
  while (index < text.length) {
    const char = text.charAt(index)
    if (char === quote) return { value, end: index + 1 }
    if (char === '\\') {
      const next = text.charAt(index + 1)
      const hex = next === 'u' ? text.slice(index + 2, index + 6) : ''
      if (/^[\da-f]{4}$/i.test(hex)) {
        value += String.fromCodePoint(Number.parseInt(hex, 16))
        index += 6
      } else {
        value += ESCAPES[next] ?? next
        index += 2
      }
      continue
    }
    value += char
    index++
  }
  return null
}

/**
 * Parses the array editor text into strings and numbers.
 *
 * Accepts `["a", "b", 2]`, `['a', 'b', 2]` and the bracket-less `'a', 'b', 2`.
 * Rejects objects, nested arrays, booleans, `null` and unquoted words.
 */
export function parseArrayValue(text: string): ParseResult<ArrayItem[]> {
  let body = text.trim()
  if (body.startsWith('[')) {
    if (!body.endsWith(']')) return { ok: false, error: ARRAY_SHAPE_HINT }
    body = body.slice(1, -1).trim()
  } else if (body.endsWith(']')) {
    return { ok: false, error: ARRAY_SHAPE_HINT }
  }
  if (body === '') return { ok: true, value: [] }

  const items: ArrayItem[] = []
  let index = 0
  for (;;) {
    while (/\s/.test(body.charAt(index))) index++
    const char = body.charAt(index)

    if (char === '"' || char === "'") {
      const quoted = readQuoted(body, index)
      if (!quoted) return { ok: false, error: 'Unclosed quote' }
      items.push(quoted.value)
      index = quoted.end
    } else {
      const comma = body.indexOf(',', index)
      const end = comma === -1 ? body.length : comma
      const token = body.slice(index, end).trim()
      if (token === '') return { ok: false, error: 'Empty array item' }
      if (token.startsWith('{') || token.startsWith('[')) {
        return { ok: false, error: ARRAY_ITEM_TYPE_ERROR }
      }
      if (/^(?:true|false|null)$/.test(token)) return { ok: false, error: ARRAY_ITEM_TYPE_ERROR }
      const parsed = parseNumber(token)
      if (parsed === null) {
        return { ok: false, error: `Wrap text in quotes: "${token.slice(0, 20)}"` }
      }
      items.push(parsed)
      index = end
    }

    while (/\s/.test(body.charAt(index))) index++
    if (index >= body.length) break
    if (body.charAt(index) !== ',') return { ok: false, error: ARRAY_SHAPE_HINT }
    index++
  }
  return { ok: true, value: items }
}

// ─── Objects ─────────────────────────────────────────────────────────────────

export function parseObjectValue(text: string): ParseResult<Record<string, unknown>> {
  if (text.trim() === '') return { ok: false, error: 'Enter a JSON object, e.g. {"key": "value"}' }
  try {
    const parsed: unknown = JSON.parse(text)
    if (isPlainObject(parsed)) return { ok: true, value: parsed }
    return { ok: false, error: 'Value must be a JSON object' }
  } catch {
    return { ok: false, error: 'Invalid JSON object' }
  }
}

// ─── Value validation + output ───────────────────────────────────────────────

/** Returns a message when `value` is not valid for `type`, otherwise null. */
export function validateValue(value: string, type: PropertyType): string | null {
  switch (type) {
    case 'number': {
      const trimmed = value.trim()
      if (trimmed === '' || trimmed === '-' || trimmed === '+') return 'Enter a number'
      return parseNumber(trimmed) === null ? 'Not a valid number' : null
    }
    case 'array': {
      const result = parseArrayValue(value)
      return result.ok ? null : result.error
    }
    case 'object': {
      const result = parseObjectValue(value)
      return result.ok ? null : result.error
    }
    default: {
      return null
    }
  }
}

/**
 * The value emitted into the JSON output. An empty number is 0; any other invalid
 * number, array or object is emitted as null (and flagged in the editor).
 */
export function coerceValue(value: string, type: PropertyType): unknown {
  switch (type) {
    case 'string': {
      return value
    }
    case 'number': {
      return value.trim() === '' ? 0 : parseNumber(value)
    }
    case 'boolean': {
      return value === 'true'
    }
    case 'null': {
      return null
    }
    case 'array': {
      const result = parseArrayValue(value)
      return result.ok ? result.value : null
    }
    case 'object': {
      const result = parseObjectValue(value)
      return result.ok ? result.value : null
    }
  }
}

/** Properties without a usable name are left out. `fromEntries` is safe for keys like `__proto__`. */
export function buildJsonOutput(state: FlexFormState): Record<string, unknown>[] {
  return state.map((object) =>
    Object.fromEntries(
      object.properties
        .filter((property) => property.key.trim() !== '')
        .map((property) => [property.key, coerceValue(property.value, property.type)]),
    ),
  )
}

// ─── Key validation ──────────────────────────────────────────────────────────

const KEY_REQUIRED = 'Property name required'
const KEY_DUPLICATE = 'Duplicate key in this object'

/** Output-level key problems (blank or duplicate). Spaces are allowed in imported keys. */
export function getKeyIssue(
  key: string,
  siblings: readonly Property[],
  propertyId: string,
): string | null {
  const trimmed = key.trim()
  if (trimmed === '') return KEY_REQUIRED
  const isDuplicate = siblings.some((p) => p.id !== propertyId && p.key.trim() === trimmed)
  return isDuplicate ? KEY_DUPLICATE : null
}

/** Edit-time key validation: the output rules plus "no spaces" for names typed by hand. */
export function validateKeyInput(
  key: string,
  siblings: readonly Property[],
  propertyId: string,
): string | null {
  if (key.trim() === '') return KEY_REQUIRED
  if (/\s/.test(key)) return 'No spaces in property names'
  return getKeyIssue(key, siblings, propertyId)
}

/** Why the first object cannot yet become the schema, or null when it can. */
export function getSchemaProblem(first: FlexObject): string | null {
  if (first.properties.some((p) => p.key.trim() === '')) {
    return 'All property names must be filled before adding another object.'
  }
  if (first.properties.length === 0)
    return 'Add at least one property before adding another object.'
  const keys = new Set(first.properties.map((p) => p.key.trim()))
  if (keys.size !== first.properties.length) {
    return 'Remove duplicate property names before continuing.'
  }
  return null
}

/** Number of fields the output would silently drop or null out. */
export function countIssues(state: FlexFormState): number {
  const [first] = state
  let issues = 0
  if (first) {
    for (const p of first.properties) {
      if (getKeyIssue(p.key, first.properties, p.id)) issues++
    }
  }
  for (const object of state) {
    for (const p of object.properties) {
      if (validateValue(p.value, p.type)) issues++
    }
  }
  return issues
}

// ─── Object factories ────────────────────────────────────────────────────────

export function createBlankObject(): FlexObject {
  return {
    id: generateId(),
    properties: [{ id: generateId(), key: '', value: '', type: 'string' }],
  }
}

/** A new object inheriting every field of `first`, holding each type's default value. */
export function createObjectFromSchema(first: FlexObject): FlexObject {
  return {
    id: generateId(),
    properties: first.properties.map((p) => ({
      id: p.id,
      key: p.key,
      type: p.type,
      value: DEFAULT_VALUE[p.type],
    })),
  }
}

// ─── Import ──────────────────────────────────────────────────────────────────

export type ImportResult =
  | {
      ok: true
      state: FlexFormState
      fieldCount: number
      /** Items of the top-level array that were not objects and were skipped. */
      skipped: number
      /** Values replaced by a default because they did not fit their field's type. */
      adjusted: number
      /** Fields flagged invalid after import (e.g. arrays holding objects). */
      invalid: number
    }
  | { ok: false; level: 'warning' | 'error'; message: string }

function inferType(value: unknown): PropertyType {
  if (value === null) return 'null'
  if (typeof value === 'boolean') return 'boolean'
  if (typeof value === 'number') return 'number'
  if (Array.isArray(value)) return 'array'
  if (typeof value === 'object') return 'object'
  return 'string'
}

/** Most common non-null type; `null` only when every value of the key is null. Ties go to the first seen. */
function dominantType(counts: Map<PropertyType, number>): PropertyType {
  let best: PropertyType = 'null'
  let bestCount = 0
  for (const [type, count] of counts) {
    if (type !== 'null' && count > bestCount) {
      best = type
      bestCount = count
    }
  }
  return best
}

function serialize(raw: unknown): string {
  if (typeof raw === 'string') return raw
  if (typeof raw === 'object' && raw !== null) return JSON.stringify(raw)
  return String(raw)
}

/** Converts one imported value to the text stored for a field of `type`. */
function convertImported(raw: unknown, type: PropertyType): { value: string; lossy: boolean } {
  const fallback = { value: DEFAULT_VALUE[type], lossy: true }
  if (raw === undefined) return { value: DEFAULT_VALUE[type], lossy: false }
  if (inferType(raw) === type) return { value: serialize(raw), lossy: false }

  switch (type) {
    case 'string': {
      return raw === null ? fallback : { value: serialize(raw), lossy: false }
    }
    case 'number': {
      return typeof raw === 'string' && parseNumber(raw) !== null
        ? { value: raw.trim(), lossy: false }
        : fallback
    }
    case 'boolean': {
      return raw === 'true' || raw === 'false' ? { value: raw, lossy: false } : fallback
    }
    default: {
      return fallback
    }
  }
}

export function importFromJson(json: unknown): ImportResult {
  if (!Array.isArray(json)) {
    return {
      ok: false,
      level: 'error',
      message: 'JSON must be an array of objects at the top level.',
    }
  }
  if (json.length === 0) {
    return { ok: false, level: 'warning', message: 'Array is empty — nothing to import.' }
  }

  const rows = json.filter((item): item is Record<string, unknown> => isPlainObject(item))
  const skipped = json.length - rows.length

  // Union of keys in first-seen order, with a per-key tally of the types it holds.
  const tallies = new Map<string, Map<PropertyType, number>>()
  for (const row of rows) {
    for (const [key, value] of Object.entries(row)) {
      const tally = tallies.get(key) ?? new Map<PropertyType, number>()
      const type = inferType(value)
      tally.set(type, (tally.get(type) ?? 0) + 1)
      tallies.set(key, tally)
    }
  }
  if (tallies.size === 0) {
    return { ok: false, level: 'error', message: 'No valid properties found in JSON.' }
  }

  const fields = [...tallies].map(([key, tally]) => ({
    id: generateId(),
    key,
    type: dominantType(tally),
  }))

  let adjusted = 0
  const state: FlexFormState = rows.map((row) => ({
    id: generateId(),
    properties: fields.map((field) => {
      const raw = Object.hasOwn(row, field.key) ? row[field.key] : undefined
      const { value, lossy } = convertImported(raw, field.type)
      if (lossy) adjusted++
      return { id: field.id, key: field.key, type: field.type, value }
    }),
  }))

  return {
    ok: true,
    state,
    fieldCount: fields.length,
    skipped,
    adjusted,
    invalid: countIssues(state),
  }
}

/** Parses file text. Strips a UTF-8 byte order mark, which `JSON.parse` rejects. */
export function importFromText(text: string): ImportResult {
  let parsed: unknown
  try {
    parsed = JSON.parse(text.startsWith('\uFEFF') ? text.slice(1) : text)
  } catch {
    return { ok: false, level: 'error', message: 'Invalid JSON file.' }
  }
  return importFromJson(parsed)
}

/** The toast text for a successful import, including anything that was changed on the way in. */
export function describeImport(result: Extract<ImportResult, { ok: true }>): string {
  const base = `Imported ${pluralize(result.state.length, 'object')} with ${pluralize(result.fieldCount, 'property', 'properties')}`
  const notes: string[] = []
  if (result.skipped > 0) notes.push(`${pluralize(result.skipped, 'non-object item')} skipped`)
  if (result.adjusted > 0) {
    notes.push(`${pluralize(result.adjusted, 'value')} reset to fit the schema`)
  }
  if (result.invalid > 0) notes.push(`${pluralize(result.invalid, 'field')} need attention`)
  return notes.length > 0 ? `${base} (${notes.join(', ')}).` : `${base}.`
}
