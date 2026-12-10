import { describe, expect, it } from 'vite-plus/test'

import {
  buildJsonOutput,
  countIssues,
  importFromJson,
  importFromText,
  parseArrayValue,
  parseNumber,
  validateKeyInput,
  validateValue,
} from '@/lib/flexform'
import { createInitialModel, flexFormReducer, type FlexAction } from '@/lib/flexform-state'
import type { FlexFormState } from '@/types/flexform'

const run = (objects: FlexFormState, ...actions: FlexAction[]) => {
  let model = createInitialModel(objects)
  for (const action of actions) model = flexFormReducer(model, action)
  return model
}

const twoFieldObject = (): FlexFormState => [
  {
    id: 'o1',
    properties: [
      { id: 'f1', key: 'name', type: 'string', value: 'a' },
      { id: 'f2', key: 'age', type: 'number', value: '3' },
    ],
  },
]

describe('parseArrayValue', () => {
  it.each([
    ['["a","b",2]', ['a', 'b', 2]],
    ["['a', 'b', 2]", ['a', 'b', 2]],
    ["'a', 'b', 2", ['a', 'b', 2]],
    ['[]', []],
    ['', []],
    ['["a, b", 1.5, -2e3]', ['a, b', 1.5, -2000]],
    [String.raw`["it\'s", 'say "hi"', "\u0041"]`, ["it's", 'say "hi"', 'A']],
  ])('accepts %s', (text, expected) => {
    expect(parseArrayValue(text)).toEqual({ ok: true, value: expected })
  })

  it.each([
    ['\'a\', {"x":1}, 2'],
    ['[1, [2, 3]]'],
    ['[true]'],
    ['[null]'],
    ['[a, b]'],
    ['["a",]'],
    ['["a" "b"]'],
    ['["a'],
    ['[1, 2'],
    ['1, 2]'],
    ['[Infinity]'],
  ])('rejects %s', (text) => {
    expect(parseArrayValue(text).ok).toBe(false)
  })
})

describe('parseNumber / validateValue', () => {
  it('is strict', () => {
    expect(parseNumber(' 12.5 ')).toBe(12.5)
    expect(parseNumber('.5')).toBe(0.5)
    for (const bad of ['', '-', '0x10', 'Infinity', '1e999', '12px', '1,5']) {
      expect(parseNumber(bad)).toBeNull()
    }
  })
  it('flags bad values per type', () => {
    expect(validateValue('', 'number')).toBe('Enter a number')
    expect(validateValue('abc', 'number')).toBe('Not a valid number')
    expect(validateValue('{', 'object')).toBe('Invalid JSON object')
    expect(validateValue('[1]', 'object')).toBe('Value must be a JSON object')
    expect(validateValue('{"a":1}', 'object')).toBeNull()
    expect(validateValue('anything', 'string')).toBeNull()
  })
})

describe('buildJsonOutput', () => {
  it('emits typed values, nulls invalid ones and drops blank keys', () => {
    const state: FlexFormState = [
      {
        id: 'o',
        properties: [
          { id: '1', key: 'n', type: 'number', value: '' },
          { id: '2', key: 'bad', type: 'number', value: 'x' },
          { id: '3', key: 'arr', type: 'array', value: "'a', 2" },
          { id: '4', key: 'obj', type: 'object', value: '{"k":1}' },
          { id: '5', key: 'b', type: 'boolean', value: 'true' },
          { id: '6', key: '  ', type: 'string', value: 'dropped' },
          { id: '7', key: '__proto__', type: 'string', value: 'safe' },
        ],
      },
    ]
    const [out] = buildJsonOutput(state)
    expect(Object.keys(out ?? {})).toEqual(['n', 'bad', 'arr', 'obj', 'b', '__proto__'])
    expect({ ...out }).toMatchObject({ n: 0, bad: null, arr: ['a', 2], obj: { k: 1 }, b: true })
    expect(Object.getOwnPropertyDescriptor(out, '__proto__')?.value).toBe('safe')
    expect(({} as Record<string, unknown>).safe).toBeUndefined()
    expect(countIssues(state)).toBe(3)
  })
})

describe('validateKeyInput', () => {
  const props = twoFieldObject()[0]!.properties
  it('applies the HTML rules', () => {
    expect(validateKeyInput('', props, 'f1')).toBe('Property name required')
    expect(validateKeyInput('a b', props, 'f1')).toBe('No spaces in property names')
    expect(validateKeyInput('age', props, 'f1')).toBe('Duplicate key in this object')
    expect(validateKeyInput('name', props, 'f1')).toBeNull()
    expect(validateKeyInput('fresh', props, 'f1')).toBeNull()
  })
})

describe('schema model', () => {
  it('blocks a second object until the schema is valid', () => {
    const blank = run([], { type: 'addObject' })
    expect(blank.objects).toHaveLength(1)
    const blocked = flexFormReducer(blank, { type: 'addObject' })
    expect(blocked.objects).toHaveLength(1)
    expect(blocked.notice?.message).toMatch(/names must be filled/)
    const again = flexFormReducer(blocked, { type: 'addObject' })
    expect(again.notice?.id).toBe((blocked.notice?.id ?? 0) + 1)
  })

  it('inherits fields with defaults and locks the schema', () => {
    const m = run(twoFieldObject(), { type: 'addObject' })
    expect(m.objects).toHaveLength(2)
    const second = m.objects[1]!
    expect(second.properties.map((p) => [p.id, p.key, p.value])).toEqual([
      ['f1', 'name', ''],
      ['f2', 'age', '0'],
    ])
    expect(flexFormReducer(m, { type: 'addProperty' }).notice).not.toBeNull()
    expect(flexFormReducer(m, { type: 'removeProperty', fieldId: 'f1' }).objects).toBe(m.objects)
  })

  it('propagates renames and type changes by field id; unlocks when one object remains', () => {
    let m = run(twoFieldObject(), { type: 'addObject' })
    m = run(m.objects, { type: 'renameField', fieldId: 'f1', key: 'title' })
    expect(m.objects.map((o) => o.properties[0]?.key)).toEqual(['title', 'title'])
    m = run(m.objects, { type: 'changeType', fieldId: 'f2', valueType: 'boolean' })
    expect(m.objects.map((o) => [o.properties[1]?.type, o.properties[1]?.value])).toEqual([
      ['boolean', 'false'],
      ['boolean', 'false'],
    ])
    m = run(m.objects, { type: 'renameField', fieldId: 'f1', key: 'bad key' })
    expect(m.objects[0]?.properties[0]?.key).toBe('title')
    m = run(m.objects, { type: 'removeObject', objectId: m.objects[1]!.id })
    expect(flexFormReducer(m, { type: 'addProperty' }).objects[0]?.properties).toHaveLength(3)
  })

  it('keeps at least one property and survives removing the first object', () => {
    const single: FlexFormState = [
      { id: 'o', properties: [{ id: 'a', key: 'k', type: 'string', value: '' }] },
    ]
    expect(
      flexFormReducer(createInitialModel(single), { type: 'removeProperty', fieldId: 'a' }).notice
        ?.message,
    ).toBe('At least one property is required.')
    let m = run(twoFieldObject(), { type: 'addObject' })
    m = run(m.objects, { type: 'removeObject', objectId: 'o1' })
    expect(m.objects).toHaveLength(1)
    expect(m.objects[0]?.properties.map((p) => p.key)).toEqual(['name', 'age'])
  })

  it('reorders defensively', () => {
    const m = run(twoFieldObject(), { type: 'addObject' }, { type: 'addObject' })
    const ids = m.objects.map((o) => o.id)
    expect(run(m.objects, { type: 'reorder', from: 0, to: 2 }).objects.map((o) => o.id)).toEqual([
      ids[1],
      ids[2],
      ids[0],
    ])
    expect(flexFormReducer(m, { type: 'reorder', from: 0, to: 9 })).toBe(m)
    expect(flexFormReducer(m, { type: 'reorder', from: 1, to: 1 })).toBe(m)
  })
})

describe('import', () => {
  it('rejects non-arrays, empty arrays and arrays without properties', () => {
    expect(importFromJson({ a: 1 })).toMatchObject({
      ok: false,
      message: 'JSON must be an array of objects at the top level.',
    })
    expect(importFromJson([])).toMatchObject({ ok: false, level: 'warning' })
    expect(importFromJson([1, 'x', null, [1]])).toMatchObject({
      ok: false,
      message: 'No valid properties found in JSON.',
    })
    expect(importFromJson([{}, {}])).toMatchObject({
      ok: false,
      message: 'No valid properties found in JSON.',
    })
    expect(importFromText('{oops')).toMatchObject({ ok: false, message: 'Invalid JSON file.' })
  })

  it('builds one schema from the union of keys, with dominant types', () => {
    const r = importFromJson([{ a: 1, b: 'x' }, { a: 2, c: true }, 5, { a: 'oops', b: null }])
    if (!r.ok) throw new Error('expected ok')
    expect(r.skipped).toBe(1)
    const keys = r.state[0]!.properties.map((p) => [p.key, p.type])
    expect(keys).toEqual([
      ['a', 'number'],
      ['b', 'string'],
      ['c', 'boolean'],
    ])
    const ids = r.state.map((o) => o.properties.map((p) => p.id))
    expect(new Set(ids.map(String)).size).toBe(1)
    expect(r.state[2]!.properties[0]!.value).toBe('0')
    expect(r.adjusted).toBe(2)
  })

  it('keeps arrays/objects, flags arrays holding objects, ignores a BOM', () => {
    const r = importFromText('\uFEFF[{"t":["a",2],"o":{"x":1},"bad":[{"y":1}]}]')
    if (!r.ok) throw new Error('expected ok')
    const byKey = Object.fromEntries(r.state[0]!.properties.map((p) => [p.key, p]))
    expect(byKey.t).toMatchObject({ type: 'array', value: '["a",2]' })
    expect(byKey.o).toMatchObject({ type: 'object', value: '{"x":1}' })
    expect(r.invalid).toBe(1)
    expect(buildJsonOutput(r.state)[0]).toEqual({ t: ['a', 2], o: { x: 1 }, bad: null })
  })

  it('handles hostile keys', () => {
    const r = importFromText('[{"__proto__":1,"constructor":2}]')
    if (!r.ok) throw new Error('expected ok')
    expect(r.state[0]!.properties.map((p) => p.key)).toEqual(['__proto__', 'constructor'])
  })
})
