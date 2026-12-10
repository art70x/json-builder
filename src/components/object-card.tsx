import { IconBrackets, IconGripVertical, IconPlus, IconTrash } from '@tabler/icons-react'
import { memo, type DragEvent, type Dispatch, type KeyboardEvent } from 'react'

import { PropertyRow } from '@/components/property-row'
import { Button } from '@/components/ui/button'
import { pluralize } from '@/lib/flexform'
import type { FlexAction } from '@/lib/flexform-state'
import type { FlexObject } from '@/types/flexform'

interface ObjectCardProperties {
  object: FlexObject
  index: number
  /** Only the first object owns the schema. */
  isSchemaOwner: boolean
  isDragging: boolean
  dispatch: Dispatch<FlexAction>
  onDragStart: (event: DragEvent, index: number) => void
  onDragEnter: (index: number) => void
  onDragOver: (event: DragEvent) => void
  onDragEnd: () => void
  onDrop: (event: DragEvent) => void
  onMove: (from: number, to: number) => void
}

function ObjectCardImpl({
  object,
  index,
  isSchemaOwner,
  isDragging,
  dispatch,
  onDragStart,
  onDragEnter,
  onDragOver,
  onDragEnd,
  onDrop,
  onMove,
}: ObjectCardProperties) {
  const handleHandleKey = (event: KeyboardEvent) => {
    if (event.key === 'ArrowUp') {
      event.preventDefault()
      onMove(index, index - 1)
    } else if (event.key === 'ArrowDown') {
      event.preventDefault()
      onMove(index, index + 1)
    }
  }

  return (
    <div
      role="group"
      aria-label={`Object ${index + 1}`}
      onDragEnter={() => onDragEnter(index)}
      onDragOver={onDragOver}
      onDrop={onDrop}
      className={`rounded-lg border border-border bg-card shadow-card transition-all duration-150 ${
        isDragging ? 'scale-[0.98] opacity-50' : ''
      }`}
    >
      {/* Card header */}
      <div className="flex items-center gap-2 rounded-t-lg border-b border-border/60 bg-muted/30 px-3 py-2">
        <button
          type="button"
          data-ocid={`object.drag_handle.${index + 1}`}
          className="cursor-grab touch-none text-muted-foreground/40 transition-colors hover:text-muted-foreground active:cursor-grabbing"
          title="Drag to reorder, or press the up and down arrow keys"
          draggable
          aria-label={`Reorder object ${index + 1}`}
          onDragStart={(event) => onDragStart(event, index)}
          onDragEnd={onDragEnd}
          onKeyDown={handleHandleKey}
        >
          <IconGripVertical className="h-3.5 w-3.5" />
        </button>

        <div className="flex flex-1 items-center gap-1.5">
          <IconBrackets className="h-3 w-3 text-primary/70" />
          <span className="font-mono text-xs font-medium text-muted-foreground">
            Object {index + 1}
          </span>
          <span className="font-mono text-xs text-muted-foreground/40">
            ({pluralize(object.properties.length, 'prop')})
          </span>
        </div>

        <Button
          data-ocid={`object.delete_button.${index + 1}`}
          variant="ghost"
          size="icon"
          onClick={() => dispatch({ type: 'removeObject', objectId: object.id })}
          aria-label={`Delete object ${index + 1}`}
          className="h-6 w-6 text-muted-foreground/50 transition-colors hover:bg-destructive/10 hover:text-destructive"
        >
          <IconTrash className="h-3 w-3" />
        </Button>
      </div>

      {/* Properties */}
      <div className={`divide-y divide-border/30 ${isSchemaOwner ? '' : 'rounded-b-lg'}`}>
        {object.properties.length === 0 ? (
          <div className="px-3 py-3 font-mono text-xs text-muted-foreground/50 italic">
            <span>{'// no properties yet'}</span>
          </div>
        ) : (
          object.properties.map((property, propertyIndex) => (
            <PropertyRow
              key={property.id}
              property={property}
              properties={object.properties}
              objectId={object.id}
              rowIndex={propertyIndex + 1}
              isSchemaOwner={isSchemaOwner}
              dispatch={dispatch}
            />
          ))
        )}
      </div>

      {/* Add property button (schema owner only) */}
      {isSchemaOwner && (
        <div className="border-t border-border/30 px-3 py-2">
          <Button
            data-ocid={`object.add_property_button.${index + 1}`}
            variant="ghost"
            size="sm"
            onClick={() => dispatch({ type: 'addProperty' })}
            className="h-6 gap-1.5 px-2 font-mono text-xs text-muted-foreground/70 hover:bg-primary/10 hover:text-primary"
          >
            <IconPlus className="h-3 w-3" />
            add property
          </Button>
        </div>
      )}
    </div>
  )
}

export const ObjectCard = memo(ObjectCardImpl)
