import { useCallback, useEffect, useRef, useState, type ChangeEvent } from 'react'
import { toast } from 'sonner'

import { AboutDialog } from '@/components/about-dialog'
import { EditorPanel } from '@/components/editor-panel'
import { Footer } from '@/components/footer'
import { Header } from '@/components/header'
import { PreviewPanel } from '@/components/preview-panel'
import { SaveDatasetDialog } from '@/components/save-dataset-dialog'
import { SavedDatasetsSheet } from '@/components/saved-datasets-sheet'
import { SchemaBar } from '@/components/schema-bar'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { useFlexForm } from '@/hooks/use-flexform'
import { useMediaQuery } from '@/hooks/use-media-query'
import {
  buildJsonOutput,
  countIssues,
  describeImport,
  importFromText,
  pluralize,
} from '@/lib/flexform'
import { MAX_IMPORT_BYTES } from '@/types/flexform'

const EXPORT_FILENAME = 'arraykit-export.json'

export default function App() {
  const { state, locked, dispatch } = useFlexForm()
  const [saveDialogOpen, setSaveDialogOpen] = useState(false)
  const [savedDatasetsOpen, setSavedDatasetsOpen] = useState(false)
  const [clearDialogOpen, setClearDialogOpen] = useState(false)
  const [aboutDialogOpen, setAboutDialogOpen] = useState(false)
  const fileInputReference = useRef<HTMLInputElement>(null)
  const isDesktop = useMediaQuery('(min-width: 768px)')

  const isEmpty = state.length === 0
  const modalOpen = saveDialogOpen || savedDatasetsOpen || clearDialogOpen || aboutDialogOpen
  const [schemaOwner] = state

  const handleImport = useCallback(
    async (event: ChangeEvent<HTMLInputElement>) => {
      const input = event.currentTarget
      const file = input.files?.[0]
      if (!file) return
      try {
        const looksLikeJson =
          file.name.toLowerCase().endsWith('.json') || file.type.includes('json')
        if (!looksLikeJson) {
          toast.error('Please select a .json file.')
          return
        }
        if (file.size > MAX_IMPORT_BYTES) {
          toast.error(`File is too large (limit ${MAX_IMPORT_BYTES / 1024 / 1024} MB).`)
          return
        }
        const result = importFromText(await file.text())
        if (!result.ok) {
          toast[result.level](result.message)
          return
        }
        dispatch({ type: 'replace', state: result.state })
        const message = describeImport(result)
        if (result.skipped > 0 || result.adjusted > 0 || result.invalid > 0) toast.warning(message)
        else toast.success(message)
      } catch {
        toast.error('Could not read this file.')
      } finally {
        input.value = ''
      }
    },
    [dispatch],
  )

  const handleExport = useCallback(() => {
    if (state.length === 0) return
    let url: string | null = null
    try {
      const jsonString = JSON.stringify(buildJsonOutput(state), null, 2)
      const blob = new Blob([jsonString], { type: 'application/json;charset=utf-8' })
      url = URL.createObjectURL(blob)
      const anchor = document.createElement('a')
      anchor.href = url
      anchor.download = EXPORT_FILENAME
      anchor.style.display = 'none'
      document.body.append(anchor)
      anchor.click()
      anchor.remove()
      const objectUrl = url
      globalThis.window.setTimeout(() => URL.revokeObjectURL(objectUrl), 1000)

      const issues = countIssues(state)
      if (issues > 0) {
        toast.warning(
          `Exported, but ${pluralize(issues, 'field')} had problems (blank names skipped, invalid values saved as null).`,
        )
      } else {
        toast.success('JSON exported')
      }
    } catch (error) {
      if (url) URL.revokeObjectURL(url)
      toast.error(error instanceof Error ? error.message : 'JSON export failed.')
    }
  }, [state])

  // Keyboard shortcuts. None of them edit text, so they also work while an input has focus.
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (!(event.ctrlKey || event.metaKey) || event.altKey || event.repeat || modalOpen) return
      switch (event.key.toLowerCase()) {
        case 'e': {
          event.preventDefault()
          handleExport()
          break
        }
        case 's': {
          event.preventDefault()
          if (state.length > 0) setSaveDialogOpen(true)
          else toast.warning('Add an object before saving.')
          break
        }
        case 'i': {
          event.preventDefault()
          fileInputReference.current?.click()
          break
        }
        default: {
          break
        }
      }
    }
    document.addEventListener('keydown', handleKeyDown)
    return () => document.removeEventListener('keydown', handleKeyDown)
  }, [handleExport, modalOpen, state.length])

  const objectCount = pluralize(state.length, 'object')
  const schemaBar = locked && schemaOwner ? <SchemaBar schema={schemaOwner} /> : null
  const editor = (
    <EditorPanel state={state} dispatch={dispatch} fileInputReference={fileInputReference} />
  )
  const preview = <PreviewPanel state={state} />

  return (
    <div className="flex h-full min-h-0 flex-col bg-background">
      {/* Toolbar */}
      <Header
        fileInputReference={fileInputReference}
        isEmpty={isEmpty}
        handleExport={handleExport}
        handleImport={handleImport}
        setClearDialogOpen={setClearDialogOpen}
        setAboutDialogOpen={setAboutDialogOpen}
        setSavedDatasetsOpen={setSavedDatasetsOpen}
        setSaveDialogOpen={setSaveDialogOpen}
      />

      {/* Main Layout: exactly one of the two is mounted */}
      <section aria-label="JSON editor" className="min-h-0 flex-1 overflow-hidden">
        {isDesktop ? (
          <div className="grid h-full min-h-0 grid-cols-2 gap-0">
            {/* Editor panel */}
            <div className="flex min-h-0 flex-col overflow-hidden border-r border-border/50">
              <div className="flex items-center gap-2 border-b border-border/40 bg-muted/10 px-4 py-2">
                <span className="font-mono text-xs font-medium text-muted-foreground/70">
                  EDITOR
                </span>
                <span className="font-mono text-xs text-muted-foreground/40">{objectCount}</span>
              </div>
              {schemaBar}
              <div className="min-h-0 flex-1 overflow-y-auto">{editor}</div>
            </div>

            {/* Preview panel */}
            <div className="flex min-h-0 flex-col overflow-hidden">
              <div className="flex items-center gap-2 border-b border-border/40 bg-muted/10 px-4 py-2">
                <span className="font-mono text-xs font-medium text-muted-foreground/70">
                  PREVIEW
                </span>
              </div>
              <div className="min-h-0 flex-1 overflow-hidden p-3">{preview}</div>
            </div>
          </div>
        ) : (
          <Tabs defaultValue="builder" className="flex h-full min-h-0 flex-col">
            <div className="border-b border-border/50 px-4 py-1">
              <TabsList className="h-8 bg-muted/30 font-mono text-xs">
                <TabsTrigger
                  value="builder"
                  className="h-6 px-3 font-mono text-xs"
                  data-ocid="editor.tab"
                >
                  Builder
                </TabsTrigger>
                <TabsTrigger
                  value="preview"
                  className="h-6 px-3 font-mono text-xs"
                  data-ocid="preview.tab"
                >
                  Preview
                </TabsTrigger>
              </TabsList>
            </div>
            <TabsContent
              value="builder"
              keepMounted
              className="m-0 flex min-h-0 flex-1 flex-col overflow-hidden"
            >
              {schemaBar}
              <div className="min-h-0 flex-1 overflow-y-auto">{editor}</div>
            </TabsContent>
            <TabsContent
              value="preview"
              keepMounted
              className="m-0 flex min-h-0 flex-1 flex-col overflow-hidden p-3"
            >
              {preview}
            </TabsContent>
          </Tabs>
        )}
      </section>

      {/* ── Footer ──────────────────────────────────────────────────── */}
      <Footer propsCount={schemaOwner?.properties.length ?? 0} />

      {/* ── Dialogs ──────────────────────────────────────────────────── */}
      <SaveDatasetDialog open={saveDialogOpen} onOpenChange={setSaveDialogOpen} state={state} />
      <AboutDialog open={aboutDialogOpen} onOpenChange={setAboutDialogOpen} />
      <SavedDatasetsSheet
        open={savedDatasetsOpen}
        onOpenChange={setSavedDatasetsOpen}
        onLoad={(loaded) => dispatch({ type: 'replace', state: loaded })}
      />

      {/* Clear All confirmation */}
      <AlertDialog open={clearDialogOpen} onOpenChange={setClearDialogOpen}>
        <AlertDialogContent data-ocid="clear_all.dialog" className="sm:max-w-md">
          <AlertDialogHeader>
            <AlertDialogTitle className="font-mono text-sm">Clear all objects?</AlertDialogTitle>
            <AlertDialogDescription className="text-xs text-muted-foreground">
              Are you sure you want to clear all objects? This cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter className="gap-2">
            <AlertDialogCancel data-ocid="clear_all.cancel_button" className="font-mono text-xs">
              Cancel
            </AlertDialogCancel>
            <AlertDialogAction
              data-ocid="clear_all.confirm_button"
              onClick={() => {
                dispatch({ type: 'clear' })
                // Base UI's alert dialog does not close itself when the action is a plain button.
                setClearDialogOpen(false)
                toast.success('All objects cleared')
              }}
              className="text-destructive-foreground bg-destructive font-mono text-xs hover:bg-destructive/90"
            >
              Clear
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}
