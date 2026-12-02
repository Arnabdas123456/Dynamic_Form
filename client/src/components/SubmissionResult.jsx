import { useState } from 'react';
import { Check, Copy, CheckCircle2, Tags } from 'lucide-react';

export default function SubmissionResult({ result }) {
  const [copied, setCopied] = useState(false);

  if (!result) return null;

  const formattedJson = JSON.stringify(result, null, 2);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(formattedJson);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  return (
    <section
      aria-labelledby="submission-result-heading"
      role="status"
      aria-live="polite"
      className="rounded-2xl border border-emerald-200 bg-card p-6 shadow-sm sm:p-8 dark:border-emerald-900/60"
    >
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3 border-b border-border pb-4">
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600 dark:bg-emerald-950/60 dark:text-emerald-400">
            <CheckCircle2 className="h-5 w-5" aria-hidden="true" />
          </div>
          <div>
            <h2
              id="submission-result-heading"
              className="text-lg font-bold text-foreground"
            >
              Mapped Submission Result
            </h2>
            <p className="text-xs text-muted-foreground">
              Values mapped to field names and AI metadata tags
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={handleCopy}
          className="inline-flex items-center gap-1.5 rounded-xl border border-border bg-muted/60 px-3.5 py-2 text-xs font-semibold text-foreground transition-colors hover:border-violet-300 hover:bg-violet-50 hover:text-violet-700 focus-visible:outline-2 focus-visible:outline-ring dark:hover:border-violet-700 dark:hover:bg-violet-950/60 dark:hover:text-violet-300"
        >
          {copied ? (
            <>
              <Check className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
              Copied JSON!
            </>
          ) : (
            <>
              <Copy className="h-3.5 w-3.5" aria-hidden="true" />
              Copy JSON
            </>
          )}
        </button>
      </div>

      <div className="mb-5 grid gap-2.5 sm:grid-cols-2">
        {result.submission.map((item) => (
          <div
            key={item.field_name}
            className="rounded-xl border border-border bg-muted/50 p-3.5"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="font-mono text-xs font-semibold text-foreground">
                {item.field_name}
              </span>
              <div className="flex flex-wrap gap-1">
                {item.tags.map((tag) => (
                  <span
                    key={tag}
                    className="inline-flex items-center gap-1 rounded-full bg-violet-100/80 px-2 py-0.5 text-[11px] font-medium text-violet-700 dark:bg-violet-950/70 dark:text-violet-300"
                  >
                    <Tags className="h-2.5 w-2.5" aria-hidden="true" />
                    {tag}
                  </span>
                ))}
              </div>
            </div>
            <p className="mt-1.5 break-words text-sm font-medium text-foreground">
              {Array.isArray(item.value)
                ? item.value.join(', ') || '—'
                : typeof item.value === 'boolean'
                  ? item.value
                    ? 'Yes'
                    : 'No'
                  : item.value || '—'}
            </p>
          </div>
        ))}
      </div>

      <div className="overflow-hidden rounded-xl border border-border bg-slate-900 dark:bg-zinc-950">
        <div className="border-b border-slate-800 px-4 py-2 text-xs font-medium text-slate-400">
          Structured JSON Output
        </div>
        <pre className="max-h-80 overflow-auto p-4 font-mono text-xs leading-relaxed text-emerald-300">
          {formattedJson}
        </pre>
      </div>
    </section>
  );
}
