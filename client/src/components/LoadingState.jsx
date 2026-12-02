import { Sparkles } from 'lucide-react';

export default function LoadingState() {
  return (
    <div
      role="status"
      aria-live="polite"
      className="rounded-2xl border border-violet-200/80 bg-card p-8 shadow-sm dark:border-violet-900/60"
    >
      <div className="flex flex-col items-center justify-center py-6 text-center">
        <div className="relative mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-violet-100 text-violet-600 dark:bg-violet-950/70 dark:text-violet-400">
          <Sparkles className="h-6 w-6 animate-pulse" aria-hidden="true" />
        </div>
        <h2 className="text-base font-semibold text-foreground">
          Designing your form with AI...
        </h2>
        <p className="mt-1 max-w-sm text-sm text-muted-foreground">
          Analyzing your prompt, selecting appropriate input types, and attaching metadata tags.
        </p>
        <div className="mt-6 w-full max-w-md space-y-3" aria-hidden="true">
          <div className="h-4 w-3/4 animate-pulse rounded-md bg-muted" />
          <div className="h-10 w-full animate-pulse rounded-xl bg-muted" />
          <div className="h-10 w-full animate-pulse rounded-xl bg-muted" />
          <div className="h-10 w-2/3 animate-pulse rounded-xl bg-muted" />
        </div>
      </div>
    </div>
  );
}
