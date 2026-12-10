import { IconTrash } from '@tabler/icons-react'
import { memo, useId, useState, type Dispatch } from 'react'

import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { validateKeyInput, validateValue } from '@/lib/flexform'
import type { FlexAction } from '@/lib/flexform-state'
import { TYPE_DOT_CLASS, TYPE_TEXT_CLASS } from '@/lib/type-styles'
import { PROPERTY_TYPES, type Property } from '@/types/flexform'

const INPUT_BASE =
  'h-7 min-w-0 flex-1 border-border/50 bg-transparent font-mono text-xs placeholder:text-muted-foreground/40 focus:border-primary/60'

interface ValueInputProperties {
  property: Property
  rowIndex: number
  invalid: boolean
  describedBy: string | undefined
  dispatch: Dispatch<FlexAction>
  objectId: string
}

function ValueInput({
  property,
  rowIndex,
  invalid,
  describedBy,
  dispatch,
  objectId,
}: ValueInputProperties) {
  const setValue = (value: string) =>
    dispatch({ type: 'setValue', objectId, fieldId: property.id, value })
  const label = `Value of ${property.key || `property ${rowIndex}`}`
  const common = {
    'aria-label': label,
    'aria-invalid': invalid,
    'aria-describedby': describedBy,
  }

  switch (property.type) {
    case 'boolean': {
      return (
        <Select
          value={property.value}
          onValueChange={(value) => {
            if (value !== null) setValue(value)
          }}
        >
          <SelectTrigger
            data-ocid={`property.select.${rowIndex}`}
            aria-label={label}
            className="h-7 min-w-0 flex-1 border-border/50 bg-transparent font-mono text-xs text-code-boolean focus:border-primary/60 max-sm:order-last max-sm:basis-full"
          >
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="true" className="font-mono text-xs text-code-boolean">
              true
            </SelectItem>
            <SelectItem value="false" className="font-mono text-xs text-code-boolean">
              false
            </SelectItem>
          </SelectContent>
        </Select>
      )
    }
    case 'null': {
      return (
        <Input
          value="null"
          disabled
          aria-label="Null value"
          className="h-7 min-w-0 flex-1 font-mono text-xs max-sm:order-last max-sm:basis-full"
        />
      )
    }
    case 'array': {
      return (
        <Input
          {...common}
          data-ocid={`property.value_input.${rowIndex}`}
          value={property.value}
          onChange={(event) => setValue(event.target.value)}
          placeholder={'["a", "b", 2]'}
          title={`Strings and numbers only, e.g. ["a", "b", 2]`}
          className={`${INPUT_BASE} text-code-string max-sm:order-last max-sm:basis-full`}
        />
      )
    }
    case 'object': {
      return (
        <Input
          {...common}
          data-ocid={`property.value_input.${rowIndex}`}
          value={property.value}
          onChange={(event) => setValue(event.target.value)}
          placeholder={'{"key": "value"}'}
          title="Enter a valid JSON object."
          className={`${INPUT_BASE} text-code-string max-sm:order-last max-sm:basis-full`}
        />
      )
    }
    case 'number': {
      return (
        <Input
          {...common}
          data-ocid={`property.value_input.${rowIndex}`}
          value={property.value}
          onChange={(event) => setValue(event.target.value)}
          placeholder="0"
          className={`${INPUT_BASE} text-code-number max-sm:order-last max-sm:basis-full`}
          type="text"
          inputMode="decimal"
        />
      )
    }
    case 'string': {
      return (
        <Input
          {...common}
          data-ocid={`property.value_input.${rowIndex}`}
          value={property.value}
          onChange={(event) => setValue(event.target.value)}
          placeholder="value"
          className={`${INPUT_BASE} text-code-string max-sm:order-last max-sm:basis-full`}
          type="text"
          inputMode="text"
        />
      )
    }
  }
}

interface PropertyRowProperties {
  property: Property
  /** Every property of this object, used for the duplicate-name check. */
  properties: readonly Property[]
  objectId: string
  rowIndex: number
  /** Only the first object owns the schema: it alone can rename, retype and remove fields. */
  isSchemaOwner: boolean
  dispatch: Dispatch<FlexAction>
}

function PropertyRowImpl({
  property,
  properties,
  objectId,
  rowIndex,
  isSchemaOwner,
  dispatch,
}: PropertyRowProperties) {
  // While the name is being edited the typed text is kept locally. It only reaches the dataset once
  // valid; an invalid draft shows its error and snaps back to the last valid name on blur.
  const [keyDraft, setKeyDraft] = useState<string | null>(null)
  const keyError = keyDraft === null ? null : validateKeyInput(keyDraft, properties, property.id)
  const valueError = validateValue(property.value, property.type)

  const keyErrorId = useId()
  const valueErrorId = useId()
  const schemaHint = isSchemaOwner ? undefined : 'Defined by Object 1'

  return (
    <div className="group flex flex-col gap-0.5 px-3 py-1.5 transition-colors hover:bg-accent/40">
      <div className="flex flex-wrap items-center gap-1.5 sm:flex-nowrap">
        {/* Key input */}
        <Input
          data-ocid={`property.input.${rowIndex}`}
          value={keyDraft ?? property.key}
          disabled={!isSchemaOwner}
          title={schemaHint}
          aria-label={`Property name ${rowIndex}`}
          aria-invalid={keyError !== null}
          aria-describedby={keyError ? keyErrorId : undefined}
          onChange={(event) => {
            const next = event.target.value
            setKeyDraft(next)
            if (validateKeyInput(next, properties, property.id) === null) {
              dispatch({ type: 'renameField', fieldId: property.id, key: next })
            }
          }}
          onBlur={() => setKeyDraft(null)}
          placeholder="key"
          className="h-7 w-32 min-w-0 shrink-0 border-border/50 bg-transparent font-mono text-xs text-code-key placeholder:text-muted-foreground/40 focus:border-primary/60 max-sm:flex-1"
        />

        <span
          className="shrink-0 text-xs text-muted-foreground/40 max-sm:hidden"
          aria-hidden="true"
        >
          :
        </span>

        {/* Value input */}
        <ValueInput
          property={property}
          rowIndex={rowIndex}
          invalid={valueError !== null}
          describedBy={valueError ? valueErrorId : undefined}
          dispatch={dispatch}
          objectId={objectId}
        />

        {/* Type select */}
        <Select
          value={property.type}
          disabled={!isSchemaOwner}
          onValueChange={(value) => {
            if (value !== null) {
              dispatch({ type: 'changeType', fieldId: property.id, valueType: value })
            }
          }}
        >
          <SelectTrigger
            data-ocid={`property.type_select.${rowIndex}`}
            aria-label={`Type of ${property.key || `property ${rowIndex}`}`}
            title={schemaHint}
            className="h-7 w-28 shrink-0 gap-1.5 border-border/50 bg-transparent font-mono text-xs focus:border-primary/60"
          >
            <span className={TYPE_DOT_CLASS[property.type]} aria-hidden="true" />
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {PROPERTY_TYPES.map((type) => (
              <SelectItem key={type} value={type} className="font-mono text-xs">
                <span className="flex items-center gap-2">
                  <span className={TYPE_DOT_CLASS[type]} aria-hidden="true" />
                  <span className={TYPE_TEXT_CLASS[type]}>{type}</span>
                </span>
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        {/* Delete button */}
        {isSchemaOwner ? (
          <Button
            data-ocid={`property.delete_button.${rowIndex}`}
            variant="ghost"
            size="icon"
            onClick={() => dispatch({ type: 'removeProperty', fieldId: property.id })}
            aria-label={`Delete property ${property.key || rowIndex}`}
            className="h-7 w-7 shrink-0 text-muted-foreground opacity-100 transition-opacity sm:opacity-0 sm:group-hover:opacity-100 focus-visible:opacity-100 hover:bg-destructive/10 hover:text-destructive"
          >
            <IconTrash className="h-3 w-3" />
          </Button>
        ) : (
          <span className="h-7 w-7 shrink-0" aria-hidden="true" />
        )}
      </div>

      {keyError && (
        <p id={keyErrorId} className="font-mono text-[10px] text-destructive" role="alert">
          {keyError}
        </p>
      )}
      {valueError && (
        <p id={valueErrorId} className="font-mono text-[10px] text-destructive">
          {valueError}
        </p>
      )}
    </div>
  )
}

export const PropertyRow = memo(PropertyRowImpl)
