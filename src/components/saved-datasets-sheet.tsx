import { IconFolderOpen, IconLoader2, IconTrash } from '@tabler/icons-react'
import type { ReactNode } from 'react'
import { toast } from 'sonner'

import { Button } from '@/components/ui/button'
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet'
import { useDeleteDataset, useGetAllDatasets } from '@/hooks/use-queries'
import { describeImport, importFromText } from '@/lib/flexform'
import type { FlexFormState } from '@/types/flexform'

const formatDate = (ms: number) =>
  new Date(ms).toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' })

interface SavedDatasetsSheetProperties {
  open: boolean
  onOpenChange: (open: boolean) => void
  onLoad: (state: FlexFormState) => void
}

export function SavedDatasetsSheet({ open, onOpenChange, onLoad }: SavedDatasetsSheetProperties) {
  const { data: datasets = [], isLoading, isError } = useGetAllDatasets()
  const { mutateAsync: deleteDataset } = useDeleteDataset()

  const handleLoad = (json: string) => {
    const result = importFromText(json)
    if (!result.ok) {
      toast[result.level](`Could not load dataset: ${result.message}`)
      return
    }
    onLoad(result.state)
    onOpenChange(false)
    const message = describeImport(result)
    if (result.adjusted > 0 || result.invalid > 0) toast.warning(message)
    else toast.success('Dataset loaded')
  }

  const handleDelete = async (id: number, name: string) => {
    try {
      await deleteDataset(id)
      toast.success(`Deleted "${name}"`)
    } catch {
      toast.error('Failed to delete dataset')
    }
  }

  let datasetContent: ReactNode
  if (isLoading) {
    datasetContent = (
      <div className="flex items-center justify-center py-12 text-muted-foreground">
        <IconLoader2 className="mr-2 h-5 w-5 animate-spin" />
        <span className="font-mono text-xs">Loading...</span>
      </div>
    )
  } else if (isError) {
    datasetContent = (
      <div role="alert" className="py-12 text-center font-mono text-xs text-destructive">
        Unable to access saved datasets. Check that this browser allows local storage.
      </div>
    )
  } else if (datasets.length === 0) {
    datasetContent = (
      <div
        data-ocid="saved_datasets.empty_state"
        className="flex flex-col items-center justify-center py-16 text-center"
      >
        <IconFolderOpen className="mb-3 h-8 w-8 text-muted-foreground/30" />
        <p className="font-mono text-sm text-muted-foreground/60">No saved datasets</p>
        <p className="mt-1 text-xs text-muted-foreground/40">
          Save a dataset from the toolbar to see it here.
        </p>
      </div>
    )
  } else {
    datasetContent = (
      <div className="h-full space-y-2 overflow-y-auto pr-2">
        {datasets.map((dataset, index) => (
          <div
            key={dataset.id}
            data-ocid={`saved_datasets.item.${index + 1}`}
            className="flex items-center gap-3 rounded-lg border border-border bg-card p-3 transition-colors hover:bg-accent/30"
          >
            <div className="min-w-0 flex-1">
              <p className="truncate font-mono text-sm text-foreground">{dataset.name}</p>
              <p className="mt-0.5 text-xs text-muted-foreground/60">
                {formatDate(dataset.created)}
              </p>
            </div>
            <div className="flex shrink-0 gap-1.5">
              <Button
                data-ocid={`saved_datasets.load_button.${index + 1}`}
                variant="outline"
                size="sm"
                onClick={() => handleLoad(dataset.json)}
                className="h-7 font-mono text-xs"
              >
                Load
              </Button>
              <Button
                data-ocid={`saved_datasets.delete_button.${index + 1}`}
                variant="ghost"
                size="icon"
                onClick={() => handleDelete(dataset.id, dataset.name)}
                aria-label={`Delete saved dataset ${dataset.name}`}
                className="h-7 w-7 text-muted-foreground/50 hover:bg-destructive/10 hover:text-destructive"
              >
                <IconTrash className="h-3.5 w-3.5" />
              </Button>
            </div>
          </div>
        ))}
      </div>
    )
  }

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent
        data-ocid="saved_datasets.sheet"
        side="right"
        className="flex w-full flex-col sm:max-w-md"
      >
        <SheetHeader>
          <SheetTitle className="font-mono text-sm">Saved Datasets</SheetTitle>
          <SheetDescription className="text-xs text-muted-foreground">
            Load or delete previously saved datasets.
          </SheetDescription>
        </SheetHeader>

        <div className="mt-4 min-h-0 flex-1 overflow-hidden">{datasetContent}</div>
      </SheetContent>
    </Sheet>
  )
}
