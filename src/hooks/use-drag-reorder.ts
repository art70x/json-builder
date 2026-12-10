import { useCallback, useRef, useState, type DragEvent } from 'react'

/** HTML5 drag-and-drop reordering for a list. Handlers are stable so list rows can be memoized. */
export function useDragReorder(onReorder: (from: number, to: number) => void) {
  const [draggingIndex, setDraggingIndex] = useState<number | null>(null)
  const fromRef = useRef<number | null>(null)
  const overRef = useRef<number | null>(null)

  const reset = useCallback(() => {
    fromRef.current = null
    overRef.current = null
    setDraggingIndex(null)
  }, [])

  const onDragStart = useCallback((event: DragEvent, index: number) => {
    fromRef.current = index
    overRef.current = index
    event.dataTransfer.effectAllowed = 'move'
    // Firefox only starts a drag when the transfer carries data.
    event.dataTransfer.setData('text/plain', String(index))
    setDraggingIndex(index)
  }, [])

  const onDragEnter = useCallback((index: number) => {
    if (fromRef.current !== null) overRef.current = index
  }, [])

  const onDragOver = useCallback((event: DragEvent) => {
    if (fromRef.current === null) return
    event.preventDefault()
    event.dataTransfer.dropEffect = 'move'
  }, [])

  const onDrop = useCallback(
    (event: DragEvent) => {
      const from = fromRef.current
      const to = overRef.current
      if (from === null) return
      event.preventDefault()
      reset()
      if (to !== null && from !== to) onReorder(from, to)
    },
    [onReorder, reset],
  )

  return { draggingIndex, onDragStart, onDragEnter, onDragOver, onDrop, onDragEnd: reset }
}
