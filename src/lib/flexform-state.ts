import {
  createBlankObject,
  createObjectFromSchema,
  generateId,
  getSchemaProblem,
  validateKeyInput,
} from '@/lib/flexform'
import {
  DEFAULT_VALUE,
  type FlexFormState,
  type Property,
  type PropertyType,
} from '@/types/flexform'

export type FlexAction =
  | { type: 'addObject' }
  | { type: 'removeObject'; objectId: string }
  | { type: 'addProperty' }
  | { type: 'removeProperty'; fieldId: string }
  | { type: 'renameField'; fieldId: string; key: string }
  | { type: 'changeType'; fieldId: string; valueType: PropertyType }
  | { type: 'setValue'; objectId: string; fieldId: string; value: string }
  | { type: 'reorder'; from: number; to: number }
  | { type: 'replace'; state: FlexFormState }
  | { type: 'clear' }

/** A message for the user. `id` changes on every notice so repeats are shown again. */
export interface Notice {
  id: number
  message: string
}

export interface FlexFormModel {
  objects: FlexFormState
  notice: Notice | null
}

export function createInitialModel(objects: FlexFormState): FlexFormModel {
  return { objects, notice: null }
}

/** With two or more objects the first one's fields are the schema and are locked. */
export function isSchemaLocked(objects: FlexFormState): boolean {
  return objects.length > 1
}

/** Why `action` cannot run right now, or null when it can. */
export function getBlockReason(objects: FlexFormState, action: FlexAction): string | null {
  const [first] = objects
  switch (action.type) {
    case 'addObject': {
      return first ? getSchemaProblem(first) : null
    }
    case 'addProperty': {
      return isSchemaLocked(objects)
        ? 'Schema is locked once you add a second object. Remove all objects except the first to edit the schema.'
        : null
    }
    case 'removeProperty': {
      if (isSchemaLocked(objects)) {
        return 'Schema is locked. Remove all objects except the first to remove properties.'
      }
      return first && first.properties.length <= 1 ? 'At least one property is required.' : null
    }
    default: {
      return null
    }
  }
}

function mapProperties(
  objects: FlexFormState,
  fieldId: string,
  update: (property: Property) => Property,
): FlexFormState {
  return objects.map((object) => ({
    ...object,
    properties: object.properties.map((p) => (p.id === fieldId ? update(p) : p)),
  }))
}

export function flexFormReducer(model: FlexFormModel, action: FlexAction): FlexFormModel {
  const { objects } = model
  const [first] = objects
  const next = (updated: FlexFormState): FlexFormModel => ({ ...model, objects: updated })

  const reason = getBlockReason(objects, action)
  if (reason) return { ...model, notice: { id: (model.notice?.id ?? 0) + 1, message: reason } }

  switch (action.type) {
    case 'addObject': {
      return next(first ? [...objects, createObjectFromSchema(first)] : [createBlankObject()])
    }
    case 'removeObject': {
      return next(objects.filter((o) => o.id !== action.objectId))
    }
    case 'addProperty': {
      if (!first) return model
      const property: Property = { id: generateId(), key: '', value: '', type: 'string' }
      return next([{ ...first, properties: [...first.properties, property] }])
    }
    case 'removeProperty': {
      if (!first) return model
      return next([
        { ...first, properties: first.properties.filter((p) => p.id !== action.fieldId) },
      ])
    }
    case 'renameField': {
      const field = first?.properties.find((p) => p.id === action.fieldId)
      if (!first || !field || field.key === action.key) return model
      if (validateKeyInput(action.key, first.properties, action.fieldId)) return model
      return next(mapProperties(objects, action.fieldId, (p) => ({ ...p, key: action.key })))
    }
    case 'changeType': {
      const field = first?.properties.find((p) => p.id === action.fieldId)
      if (!field || field.type === action.valueType) return model
      return next(
        mapProperties(objects, action.fieldId, (p) => ({
          ...p,
          type: action.valueType,
          value: DEFAULT_VALUE[action.valueType],
        })),
      )
    }
    case 'setValue': {
      return next(
        objects.map((object) =>
          object.id === action.objectId
            ? {
                ...object,
                properties: object.properties.map((p) =>
                  p.id === action.fieldId ? { ...p, value: action.value } : p,
                ),
              }
            : object,
        ),
      )
    }
    case 'reorder': {
      const { from, to } = action
      const inRange = (i: number) => Number.isInteger(i) && i >= 0 && i < objects.length
      if (from === to || !inRange(from) || !inRange(to)) return model
      const reordered = [...objects]
      const [moved] = reordered.splice(from, 1)
      if (!moved) return model
      reordered.splice(to, 0, moved)
      return next(reordered)
    }
    case 'replace': {
      return next(action.state)
    }
    case 'clear': {
      return next([])
    }
  }
}
