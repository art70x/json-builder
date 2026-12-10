import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { type ReactNode } from 'react'

import { Toaster } from '@/components/ui/sonner'
import { TooltipProvider } from '@/components/ui/tooltip'

const queryClient = new QueryClient()

type Properties = {
  children: ReactNode
}

export function Layout({ children }: Properties) {
  return (
    <div className="flex h-dvh flex-col">
      <a
        className="sr-only hover:underline focus-visible:not-sr-only focus-visible:absolute focus-visible:top-2 focus-visible:left-2 focus-visible:z-50 focus-visible:bg-foreground focus-visible:px-4 focus-visible:py-3 focus-visible:text-background"
        href="#content"
      >
        Skip to main content
      </a>
      <QueryClientProvider client={queryClient}>
        <TooltipProvider>
          <main id="content" className="min-h-0 flex-1" tabIndex={-1}>
            {children}
          </main>
        </TooltipProvider>
      </QueryClientProvider>
      <Toaster position="bottom-right" toastOptions={{ className: 'font-mono text-xs' }} />
    </div>
  )
}
