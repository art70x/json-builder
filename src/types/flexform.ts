export const PROPERTY_TYPES = ['string', 'number', 'boolean', 'array', 'object', 'null'] as const

export type PropertyType = (typeof PROPERTY_TYPES)[number]

/**
 * One typed property of an object.
 *
 * `id` doubles as the schema field id: once a dataset has more than one object, every object
 * carries exactly one property per field and the properties of a field share the same `id`.
 * Renames and type changes are applied by id, never by matching key text.
 */
export interface Property {
  id: string
  key: string
  /** Always stored as the raw text the user typed; see `coerceValue` for the emitted value. */
  value: string
  type: PropertyType
}

export interface FlexObject {
  id: string
  properties: Property[]
}

export type FlexFormState = FlexObject[]

/** Value a property takes when its type is chosen, or when a new object inherits the schema. */
export const DEFAULT_VALUE: Record<PropertyType, string> = {
  string: '',
  number: '0',
  boolean: 'false',
  array: '[]',
  object: '{}',
  null: 'null',
}

/** Largest file the importer will read. Bigger files freeze the tab while highlighting. */
export const MAX_IMPORT_BYTES = 10 * 1024 * 1024

export const SAMPLE_STATE: FlexFormState = [
  {
    id: 'sample-1',
    properties: [
      { id: 'p1', key: 'id', value: '1', type: 'number' },
      { id: 'p2', key: 'name', value: 'Alice Chen', type: 'string' },
      { id: 'p3', key: 'email', value: 'alice@example.com', type: 'string' },
      { id: 'p4', key: 'age', value: '28', type: 'number' },
      { id: 'p5', key: 'active', value: 'true', type: 'boolean' },
    ],
  },
]
