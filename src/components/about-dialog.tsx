import { IconBrackets, IconBrandGithub, IconExternalLink } from '@tabler/icons-react'

import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'

interface AboutDialogProperties {
  open: boolean
  onOpenChange: (open: boolean) => void
}

export function AboutDialog({ open, onOpenChange }: AboutDialogProperties) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent data-ocid="about.dialog" className="sm:max-w-md">
        <DialogHeader className="items-center pt-2 text-center">
          <div className="mb-2 flex size-12 items-center justify-center rounded-xl bg-primary/15 text-primary shadow-glow">
            <IconBrackets className="size-7" />
          </div>
          <DialogTitle className="font-mono text-base tracking-wide">ArrayKit</DialogTitle>
          <DialogDescription className="text-xs">Build JSON, visually.</DialogDescription>
        </DialogHeader>

        <div className="space-y-4 py-2">
          <p className="text-center text-sm leading-relaxed text-muted-foreground">
            A visual workspace for building structured JSON datasets. Define typed properties,
            create objects, and inspect your output in a live preview.
          </p>

          <div className="rounded-lg border border-border/60 bg-muted/20 p-3">
            <p className="font-mono text-[11px] font-medium text-foreground">
              LOCAL-FIRST BY DESIGN
            </p>
            <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
              ArrayKit runs in your browser. Saved datasets stay in local browser storage; no
              account or backend is required.
            </p>
          </div>
        </div>

        <DialogFooter className="flex-row items-center justify-between sm:justify-between">
          <a
            href="https://github.com/art70x/arraykit"
            target="_blank"
            rel="noopener noreferrer"
            data-ocid="about.repository_link"
            className="inline-flex h-8 items-center gap-2 rounded-md px-2 text-xs text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
          >
            <IconBrandGithub className="size-4" />
            GitHub repository
            <IconExternalLink className="size-3" />
          </a>
          <Button size="sm" onClick={() => onOpenChange(false)} className="font-mono text-xs">
            Close
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
