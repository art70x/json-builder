import { TYPE_DOT_CLASS } from '@/lib/type-styles'
import type { FlexObject } from '@/types/flexform'

interface SchemaBarProperties {
  /** The object whose fields define the schema. */
  schema: FlexObject
}

/** Shown once a second object exists: the fields every object now shares. */
export function SchemaBar({ schema }: SchemaBarProperties) {
  return (
    <div
      data-ocid="editor.schema_bar"
      className="flex flex-wrap items-center gap-1.5 border-b border-border/40 bg-muted/10 px-4 py-2"
    >
      <span className="font-mono text-xs font-medium text-muted-foreground/70">SCHEMA</span>
      {schema.properties.map((property) => (
        <span
          key={property.id}
          className="inline-flex max-w-40 items-center gap-1.5 rounded-full border border-border/60 bg-card px-2 py-0.5 font-mono text-xs text-muted-foreground"
        >
          <span className={TYPE_DOT_CLASS[property.type]} aria-hidden="true" />
          <span className="truncate">{property.key}</span>
          <span className="text-muted-foreground/40">{property.type}</span>
        </span>
      ))}
    </div>
  )
}
