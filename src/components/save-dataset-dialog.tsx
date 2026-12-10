import { IconDeviceFloppy, IconLoader2 } from '@tabler/icons-react'
import { useState } from 'react'
import { toast } from 'sonner'

import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { useSaveDataset } from '@/hooks/use-queries'
import { buildJsonOutput } from '@/lib/flexform'
import type { FlexFormState } from '@/types/flexform'

interface SaveDatasetDialogProperties {
  open: boolean
  onOpenChange: (open: boolean) => void
  state: FlexFormState
}

export function SaveDatasetDialog({ open, onOpenChange, state }: SaveDatasetDialogProperties) {
  const [name, setName] = useState('')
  const { mutateAsync: saveDataset, isPending } = useSaveDataset()

  const handleOpenChange = (next: boolean) => {
    if (!next) setName('')
    onOpenChange(next)
  }

  const handleSave = async () => {
    if (isPending) return
    const trimmed = name.trim()
    if (trimmed === '') {
      toast.error('Please enter a dataset name')
      return
    }
    if (state.length === 0) {
      toast.error('Add at least one object before saving')
      return
    }
    try {
      const json = JSON.stringify(buildJsonOutput(state), null, 2)
      await saveDataset({ name: trimmed, json })
      toast.success(`Dataset "${trimmed}" saved`)
      handleOpenChange(false)
    } catch {
      toast.error('Failed to save dataset')
    }
  }

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent data-ocid="save_dataset.dialog" className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="font-mono text-sm">Save Dataset</DialogTitle>
          <DialogDescription className="text-xs text-muted-foreground">
            Save the current JSON structure with a name for later retrieval.
          </DialogDescription>
        </DialogHeader>
        <div className="py-2">
          <Input
            data-ocid="save_dataset.input"
            value={name}
            onChange={(event) => setName(event.target.value)}
            placeholder="dataset-name"
            aria-label="Dataset name"
            maxLength={80}
            className="font-mono text-sm"
            onKeyDown={(event) => {
              if (event.key === 'Enter') {
                event.preventDefault()
                void handleSave()
              }
            }}
            autoFocus
          />
        </div>
        <DialogFooter className="gap-2">
          <Button
            data-ocid="save_dataset.cancel_button"
            variant="outline"
            size="sm"
            onClick={() => handleOpenChange(false)}
            className="font-mono text-xs"
          >
            Cancel
          </Button>
          <Button
            data-ocid="save_dataset.submit_button"
            size="sm"
            onClick={handleSave}
            disabled={isPending}
            className="font-mono text-xs"
          >
            {isPending ? (
              <IconLoader2 className="mr-1 h-3 w-3 animate-spin" />
            ) : (
              <IconDeviceFloppy className="mr-1 h-3 w-3" />
            )}
            {isPending ? 'Saving...' : 'Save'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
