import { Sparkles } from 'lucide-react';
import ModeToggle from './ModeToggle';

export default function Header() {
  return (
    <header className="sticky top-0 z-30 border-b border-border bg-card/90 backdrop-blur-md">
      <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3.5 sm:px-6 lg:px-8">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-violet-600 to-indigo-600 text-white shadow-sm shadow-violet-200 dark:shadow-violet-950/50">
            <Sparkles className="h-5 w-5" aria-hidden="true" />
          </div>
          <div className="flex items-center gap-2.5">
            <span className="text-lg font-bold tracking-tight text-foreground">
              FormGen AI
            </span>
            <span className="inline-flex items-center rounded-full border border-violet-200 bg-violet-50 px-2.5 py-0.5 text-xs font-semibold text-violet-700 dark:border-violet-800 dark:bg-violet-950/60 dark:text-violet-300">
              AI Powered
            </span>
          </div>
        </div>

        <nav aria-label="Primary navigation" className="flex items-center gap-5">
          <a
            href="#prompt-builder"
            className="hidden text-sm font-medium text-muted-foreground transition-colors hover:text-violet-600 dark:hover:text-violet-400 sm:inline-block"
          >
            Prompt Builder
          </a>
          <a
            href="#form-preview"
            className="hidden text-sm font-medium text-muted-foreground transition-colors hover:text-violet-600 dark:hover:text-violet-400 sm:inline-block"
          >
            Form Preview
          </a>
          <ModeToggle />
        </nav>
      </div>
    </header>
  );
}
