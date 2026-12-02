import { useId } from 'react';
import { Wand2, Loader2, AlertTriangle, FlaskConical } from 'lucide-react';
import ExamplePrompts from './ExamplePrompts';

export default function PromptInput({
  prompt,
  onPromptChange,
  onGenerate,
  onUseDemoFallback,
  isLoading,
  error,
  canUseDemoFallback,
}) {
  const textareaId = useId();
  const errorId = useId();

  const handleSubmit = (e) => {
    e.preventDefault();
    onGenerate();
  };

  return (
    <section
      id="prompt-builder"
      aria-labelledby="prompt-heading"
      className="rounded-2xl border border-border bg-card p-6 shadow-sm sm:p-8"
    >
      <div className="mb-6">
        <h1
          id="prompt-heading"
          className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl"
        >
          Create Any Form With AI
        </h1>
        <p className="mt-2 text-sm text-muted-foreground sm:text-base">
          Describe what you need, and let AI build a functional form for you.
        </p>
      </div>

      <form onSubmit={handleSubmit} noValidate>
        <div className="space-y-2">
          <label
            htmlFor={textareaId}
            className="block text-sm font-medium text-foreground"
          >
            Describe your form fields, audience, and requirements
          </label>
          <textarea
            id={textareaId}
            rows={4}
            value={prompt}
            onChange={(e) => onPromptChange(e.target.value)}
            placeholder="e.g., I need a registration form for a doctors' conference with Name, Medical License Number, Email, and Dietary Restrictions."
            aria-invalid={error ? 'true' : 'false'}
            aria-describedby={error ? errorId : undefined}
            disabled={isLoading}
            className="w-full resize-y rounded-xl border border-input bg-background px-4 py-3 text-foreground placeholder:text-muted-foreground transition-colors focus:border-violet-600 focus:outline-none focus:ring-3 focus:ring-violet-600/15 disabled:cursor-not-allowed disabled:opacity-60"
          />
        </div>

        {error && (
          <div
            id={errorId}
            role="alert"
            className="mt-4 rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-800 dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-200"
          >
            <div className="flex items-start gap-2.5">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600 dark:text-rose-400" aria-hidden="true" />
              <div className="flex-1">
                <p className="font-medium">{error}</p>
                {canUseDemoFallback && (
                  <button
                    type="button"
                    onClick={onUseDemoFallback}
                    disabled={isLoading}
                    className="mt-2.5 inline-flex items-center gap-1.5 rounded-lg border border-violet-300 bg-card px-3 py-1.5 text-xs font-semibold text-violet-700 shadow-xs transition-colors hover:bg-violet-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-600 dark:border-violet-800 dark:text-violet-300 dark:hover:bg-violet-950/60"
                  >
                    <FlaskConical className="h-3.5 w-3.5" aria-hidden="true" />
                    Generate with Local Demo Fallback
                  </button>
                )}
              </div>
            </div>
          </div>
        )}

        <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
          <span className="text-xs text-muted-foreground">
            Supports text, email, phone, date, select, radio, checkbox, and more
          </span>
          <button
            type="submit"
            disabled={isLoading}
            className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-violet-600 px-6 py-2.5 text-sm font-semibold text-white shadow-sm shadow-violet-200 transition-all hover:bg-violet-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-600 disabled:cursor-not-allowed disabled:opacity-65 dark:shadow-violet-950/50"
          >
            {isLoading ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                Generating Form...
              </>
            ) : (
              <>
                <Wand2 className="h-4 w-4" aria-hidden="true" />
                Generate Form
              </>
            )}
          </button>
        </div>
      </form>

      <ExamplePrompts
        onSelect={(examplePrompt) => onPromptChange(examplePrompt)}
        disabled={isLoading}
      />
    </section>
  );
}
