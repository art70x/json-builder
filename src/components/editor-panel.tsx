import { IconPlus } from '@tabler/icons-react'
import { useCallback, useEffect, useRef, type Dispatch, type RefObject } from 'react'

import { ObjectCard } from '@/components/object-card'
import { Button } from '@/components/ui/button'
import { useDragReorder } from '@/hooks/use-drag-reorder'
import type { FlexAction } from '@/lib/flexform-state'
import type { FlexFormState } from '@/types/flexform'

interface EditorPanelProperties {
  state: FlexFormState
  dispatch: Dispatch<FlexAction>
  fileInputReference: RefObject<HTMLInputElement | null>
}

export function EditorPanel({ state, dispatch, fileInputReference }: EditorPanelProperties) {
  const bottomReference = useRef<HTMLDivElement>(null)
  /** Object count at the moment the user pressed add; set so only that add scrolls. */
  const addedFromCount = useRef<number | null>(null)

  const reorder = useCallback(
    (from: number, to: number) => dispatch({ type: 'reorder', from, to }),
    [dispatch],
  )
  const drag = useDragReorder(reorder)

  // Bring a newly added object into view. Imports, removals and refused adds do not scroll.
  useEffect(() => {
    if (addedFromCount.current !== null && state.length === addedFromCount.current + 1) {
      const reduceMotion = globalThis.matchMedia('(prefers-reduced-motion: reduce)').matches
      bottomReference.current?.scrollIntoView({
        behavior: reduceMotion ? 'auto' : 'smooth',
        block: 'end',
      })
    }
    addedFromCount.current = null
  }, [state.length])

  const addObject = () => {
    addedFromCount.current = state.length
    dispatch({ type: 'addObject' })
  }

  return (
    <div className="flex h-full min-h-0 flex-col">
      <div className="space-y-3 p-4">
        {state.length === 0 ? (
          <div
            data-ocid="editor.empty_state"
            className="flex flex-col items-center justify-center px-6 py-16 text-center"
          >
            {/* Terminal prompt art */}
            <div className="mb-6 w-full max-w-64 text-left font-mono text-xs leading-relaxed select-none">
              <div className="mb-1 text-muted-foreground/25">
                <span className="text-code-punctuation/50">{'// '}</span>
                <span>arraykit v1.0</span>
              </div>
              <div className="mb-3 text-muted-foreground/20">
                <span className="text-code-punctuation/40">{'─'.repeat(30)}</span>
              </div>
              <div className="space-y-1">
                <div>
                  <span className="text-primary/60">{'>'}</span>
                  <span className="ml-2 text-muted-foreground/40">workspace</span>
                  <span className="ml-1 text-code-string/50">empty</span>
                </div>
                <div>
                  <span className="text-primary/60">{'>'}</span>
                  <span className="ml-2 text-muted-foreground/35">objects</span>
                  <span className="ml-1 text-code-number/50">0</span>
                </div>
                <div className="flex items-center gap-0">
                  <span className="text-primary/70">{'$'}</span>
                  <span className="ml-2 text-muted-foreground/50">add-object</span>
                  <span className="ml-1 animate-blink text-primary/60">▌</span>
                </div>
              </div>
            </div>
            <Button onClick={addObject} size="sm" className="h-8 gap-1.5 font-mono text-xs">
              <IconPlus className="h-3.5 w-3.5" />
              New Object
            </Button>
            <p className="mt-3 font-mono text-xs text-muted-foreground/35">
              or import a{' '}
              <button
                type="button"
                onClick={() => fileInputReference.current?.click()}
                className="cursor-pointer text-primary/50 underline underline-offset-2 transition-colors hover:text-primary/80"
              >
                .json file
              </button>
            </p>
          </div>
        ) : (
          state.map((object, index) => (
            <ObjectCard
              key={object.id}
              object={object}
              index={index}
              isSchemaOwner={index === 0}
              isDragging={drag.draggingIndex === index}
              dispatch={dispatch}
              onDragStart={drag.onDragStart}
              onDragEnter={drag.onDragEnter}
              onDragOver={drag.onDragOver}
              onDragEnd={drag.onDragEnd}
              onDrop={drag.onDrop}
              onMove={reorder}
            />
          ))
        )}
        {/* Scroll sentinel */}
        <div ref={bottomReference} />
      </div>

      {/* Add Object button */}
      {state.length > 0 && (
        <div className="border-t border-border/50 bg-background/50 p-4">
          <Button
            data-ocid="editor.primary_button"
            variant="outline"
            onClick={addObject}
            className="h-8 w-full gap-2 border-dashed border-border font-mono text-xs hover:border-primary/60 hover:bg-primary/5 hover:text-primary"
          >
            <IconPlus className="h-3.5 w-3.5" />
            Add Object
          </Button>
        </div>
      )}
    </div>
  )
}
