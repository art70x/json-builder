import {
  IconBrackets,
  IconChevronDown,
  IconDeviceFloppy,
  IconDownload,
  IconFolderOpen,
  IconInfoCircle,
  IconRotate,
  IconUpload,
} from '@tabler/icons-react'
import type { ChangeEvent, RefObject } from 'react'

import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'
import { MOD_KEY } from '@/lib/platform'

type HeaderProperties = {
  fileInputReference: RefObject<HTMLInputElement | null>
  /** True while there are no objects: nothing to export, save or clear. */
  isEmpty: boolean
  handleImport: (event: ChangeEvent<HTMLInputElement>) => void
  handleExport: () => void
  setSaveDialogOpen: (open: boolean) => void
  setSavedDatasetsOpen: (open: boolean) => void
  setClearDialogOpen: (open: boolean) => void
  setAboutDialogOpen: (open: boolean) => void
}

export function Header({
  fileInputReference,
  isEmpty,
  handleImport,
  handleExport,
  setSaveDialogOpen,
  setSavedDatasetsOpen,
  setClearDialogOpen,
  setAboutDialogOpen,
}: HeaderProperties) {
  return (
    <header
      aria-label="Application toolbar"
      className="sticky top-0 z-40 border-b border-border/60 bg-background/95 backdrop-blur-sm"
    >
      <div className="flex h-12 items-center gap-2 px-4">
        {/* Brand */}
        <div className="mr-auto flex items-center gap-2">
          <div className="drop-shadow-glow flex items-center gap-1.5 rounded-lg bg-primary/15 p-1 shadow-glow">
            <IconBrackets className="h-4 w-4 text-primary" />
          </div>

          <span className="font-mono text-sm font-semibold tracking-widest text-muted-foreground transition-colors duration-200 select-none hover:text-foreground">
            ArrayKit
            <span className="ml-0.5 animate-blink text-primary/70">_</span>
          </span>
        </div>

        {/* Actions */}
        <div className="flex items-center gap-1.5">
          <input
            ref={fileInputReference}
            type="file"
            accept=".json,application/json"
            onChange={handleImport}
            className="hidden"
            aria-label="Import JSON file"
          />

          <Tooltip>
            <TooltipTrigger
              render={
                <Button
                  data-ocid="toolbar.upload_button"
                  variant="ghost"
                  size="sm"
                  onClick={() => fileInputReference.current?.click()}
                  aria-label="Import JSON file"
                  className="h-8 gap-1.5 font-mono text-xs text-muted-foreground transition-all duration-150 hover:text-foreground"
                />
              }
            >
              <IconUpload className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Import</span>
            </TooltipTrigger>
            <TooltipContent className="text-xs">Import JSON file ({MOD_KEY}I)</TooltipContent>
          </Tooltip>

          <Tooltip>
            <TooltipTrigger
              render={
                <Button
                  data-ocid="toolbar.primary_button"
                  variant="default"
                  size="sm"
                  onClick={handleExport}
                  disabled={isEmpty}
                  className="h-8 gap-1.5 font-mono text-xs shadow-sm transition-all duration-150"
                />
              }
            >
              <IconDownload className="h-3.5 w-3.5" />
              Export
            </TooltipTrigger>
            <TooltipContent className="text-xs">
              {isEmpty ? 'Add an object to export' : `Export as .json file (${MOD_KEY}E)`}
            </TooltipContent>
          </Tooltip>

          <DropdownMenu>
            <Tooltip>
              <TooltipTrigger
                render={
                  <DropdownMenuTrigger
                    render={
                      <Button
                        data-ocid="toolbar.dropdown_menu"
                        variant="ghost"
                        size="sm"
                        className="h-8 gap-1 px-2 font-mono text-xs text-muted-foreground transition-all duration-150 hover:text-foreground"
                        aria-label="More actions"
                      />
                    }
                  />
                }
              >
                <IconChevronDown className="h-3.5 w-3.5" />
              </TooltipTrigger>
              <TooltipContent className="text-xs">More actions</TooltipContent>
            </Tooltip>

            <DropdownMenuContent align="end" className="w-44 font-mono text-xs">
              <DropdownMenuItem
                data-ocid="toolbar.save_button"
                disabled={isEmpty}
                onClick={() => setSaveDialogOpen(true)}
                className="cursor-pointer gap-2 text-xs"
              >
                <IconDeviceFloppy className="h-3.5 w-3.5 text-muted-foreground" />
                <span>Save dataset</span>
                <span className="ml-auto text-muted-foreground/50">{MOD_KEY}S</span>
              </DropdownMenuItem>

              <DropdownMenuItem
                data-ocid="toolbar.open_modal_button"
                onClick={() => setSavedDatasetsOpen(true)}
                className="cursor-pointer gap-2 text-xs"
              >
                <IconFolderOpen className="h-3.5 w-3.5 text-muted-foreground" />
                <span>Saved datasets</span>
              </DropdownMenuItem>

              <DropdownMenuSeparator />

              <DropdownMenuItem
                data-ocid="toolbar.delete_button"
                disabled={isEmpty}
                onClick={() => setClearDialogOpen(true)}
                className="cursor-pointer gap-2 text-xs text-destructive focus:bg-destructive/10 focus:text-destructive"
              >
                <IconRotate className="h-3.5 w-3.5" />
                <span>Clear all</span>
              </DropdownMenuItem>

              <DropdownMenuSeparator />

              <DropdownMenuItem
                data-ocid="toolbar.about_button"
                onClick={() => setAboutDialogOpen(true)}
                className="cursor-pointer gap-2 text-xs"
              >
                <IconInfoCircle className="h-3.5 w-3.5 text-muted-foreground" />
                <span>About ArrayKit</span>
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>
    </header>
  )
}
