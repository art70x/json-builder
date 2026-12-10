const CURRENT_YEAR = new Date().getFullYear()

type FooterProperties = {
  propsCount: number
}

export function Footer({ propsCount }: FooterProperties) {
  return (
    <footer
      aria-label="Application footer"
      className="flex items-center justify-between border-t border-border/40 px-4 py-2.5"
    >
      <span className="font-mono text-xs text-muted-foreground/40">
        <span className="text-muted-foreground/25">{'{'}</span>
        <span className="mx-1 text-muted-foreground/60">{propsCount} props</span>
        <span className="text-muted-foreground/25">{'}'}</span>
      </span>

      <a
        href="https://art70x.github.io/"
        target="_blank"
        rel="noopener noreferrer"
        className="font-mono text-xs text-muted-foreground/40 transition-colors hover:text-muted-foreground/70"
      >
        &copy; {CURRENT_YEAR}. Built with ♥ by art70x
      </a>
    </footer>
  )
}
