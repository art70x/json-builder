import {
  IconAlignLeft,
  IconArrowsDiagonalMinimize2,
  IconCheck,
  IconCopy,
  IconFileCode,
} from '@tabler/icons-react'
import { useDeferredValue, useEffect, useMemo, useRef, useState } from 'react'
import { toast } from 'sonner'

import { JsonHighlight } from '@/components/json-highlight'
import { Button } from '@/components/ui/button'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'
import { buildJsonOutput, countIssues, pluralize } from '@/lib/flexform'
import type { FlexFormState } from '@/types/flexform'

interface PreviewPanelProperties {
  state: FlexFormState
}

export function PreviewPanel({ state }: PreviewPanelProperties) {
  const [copied, setCopied] = useState(false)
  const [compact, setCompact] = useState(false)
  const copyTimer = useRef<ReturnType<typeof setTimeout> | null>(null)

  // Typing stays responsive on large datasets: the preview catches up between keystrokes.
  const deferredState = useDeferredValue(state)
  const { jsonString, lineCount, issues } = useMemo(() => {
    const output = buildJsonOutput(deferredState)
    const text = compact ? JSON.stringify(output) : JSON.stringify(output, null, 2)
    return {
      jsonString: text,
      lineCount: compact ? 1 : text.split('\n').length,
      issues: countIssues(deferredState),
    }
  }, [deferredState, compact])

  useEffect(
    () => () => {
      if (copyTimer.current) clearTimeout(copyTimer.current)
    },
    [],
  )

  const handleCopy = async () => {
    try {
      if (!navigator.clipboard?.writeText) {
        throw new Error('Clipboard access is unavailable in this browser.')
      }
      await navigator.clipboard.writeText(jsonString)
      setCopied(true)
      if (copyTimer.current) clearTimeout(copyTimer.current)
      copyTimer.current = setTimeout(() => setCopied(false), 1800)
      toast.success('Copied to clipboard')
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Failed to copy')
    }
  }

  return (
    <div
      data-ocid="preview.panel"
      className="terminal-bg flex h-full flex-col overflow-hidden rounded-lg border border-border"
    >
      {/* Header */}
      <div className="flex items-center justify-between border-b border-border/60 bg-muted/20 px-4 py-2.5">
        <div className="flex items-center gap-2">
          <IconFileCode className="h-3.5 w-3.5 text-primary/70" />
          <span className="font-mono text-xs font-medium text-muted-foreground">JSON Preview</span>
          <span className="font-mono text-xs text-muted-foreground/40">
            {pluralize(state.length, 'object')}
          </span>
        </div>
        <div className="flex items-center gap-1">
          {/* Format toggle */}
          <Tooltip>
            <TooltipTrigger
              render={
                <Button
                  data-ocid="preview.toggle"
                  variant="ghost"
                  size="icon"
                  onClick={() => setCompact((c) => !c)}
                  aria-label={compact ? 'Switch to pretty print' : 'Switch to compact JSON'}
                  className="h-7 w-7 text-muted-foreground/60 hover:text-primary"
                />
              }
            >
              {compact ? (
                <IconAlignLeft className="h-3.5 w-3.5" />
              ) : (
                <IconArrowsDiagonalMinimize2 className="h-3.5 w-3.5" />
              )}
            </TooltipTrigger>
            <TooltipContent side="left" className="text-xs">
              {compact ? 'Switch to pretty-print' : 'Switch to compact'}
            </TooltipContent>
          </Tooltip>

          {/* Copy */}
          <Tooltip>
            <TooltipTrigger
              render={
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={handleCopy}
                  aria-label="Copy JSON to clipboard"
                  className="h-7 w-7 text-muted-foreground/60 hover:text-primary"
                />
              }
            >
              {copied ? (
                <IconCheck className="h-3.5 w-3.5 text-primary" />
              ) : (
                <IconCopy className="h-3.5 w-3.5" />
              )}
            </TooltipTrigger>
            <TooltipContent side="left" className="text-xs">
              Copy JSON
            </TooltipContent>
          </Tooltip>
        </div>
      </div>

      {/* Code */}
      <div className="min-h-0 flex-1 overflow-auto">
        <JsonHighlight
          json={jsonString}
          wrap={compact}
          className="m-0 min-h-full p-4 font-mono text-xs leading-relaxed text-foreground/90"
        />
      </div>

      {/* Footer stats */}
      <div className="flex gap-4 border-t border-border/40 bg-muted/10 px-4 py-1.5">
        <span className="font-mono text-xs text-muted-foreground/50">
          {jsonString.length} chars
        </span>
        <span className="font-mono text-xs text-muted-foreground/50">
          {pluralize(lineCount, 'line')}
        </span>
        {issues > 0 && (
          <span role="status" className="font-mono text-xs text-destructive">
            {pluralize(issues, 'field')} need attention
          </span>
        )}
      </div>
    </div>
  )
}
