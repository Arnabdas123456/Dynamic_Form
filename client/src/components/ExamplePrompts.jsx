import { Stethoscope, Landmark, GraduationCap } from 'lucide-react';

export const EXAMPLE_PROMPTS = [
  {
    id: 'doctors',
    title: 'Doctors Conference Registration',
    icon: Stethoscope,
    prompt:
      'Create a doctors conference registration form with Name, Medical License Number, Email and Dietary Restrictions.',
  },
  {
    id: 'fintech',
    title: 'Fintech Conference Registration',
    icon: Landmark,
    prompt:
      'Create a fintech conference registration form with Name, Mobile Number, Company Name and Business Pain Points.',
  },
  {
    id: 'student',
    title: 'Student Registration Form',
    icon: GraduationCap,
    prompt:
      'Create a student registration form with Name, Email, College Name, Department and Date of Birth.',
  },
];

export default function ExamplePrompts({ onSelect, disabled }) {
  return (
    <div className="mt-5">
      <p className="mb-2.5 text-xs font-semibold tracking-wider text-muted-foreground uppercase">
        Try an example prompt
      </p>
      <div className="grid gap-2.5 sm:grid-cols-3">
        {EXAMPLE_PROMPTS.map((example) => {
          const Icon = example.icon;
          return (
            <button
              key={example.id}
              type="button"
              disabled={disabled}
              onClick={() => onSelect(example.prompt)}
              className="group flex items-start gap-2.5 rounded-xl border border-border bg-muted/60 p-3 text-left transition-all hover:border-violet-300 hover:bg-violet-50/60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-600 disabled:cursor-not-allowed disabled:opacity-50 dark:hover:border-violet-700 dark:hover:bg-violet-950/40"
            >
              <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-card text-violet-600 shadow-xs ring-1 ring-border transition-colors group-hover:bg-violet-600 group-hover:text-white group-hover:ring-violet-600 dark:text-violet-400">
                <Icon className="h-4 w-4" aria-hidden="true" />
              </span>
              <span className="text-xs font-semibold leading-snug text-foreground group-hover:text-violet-900 dark:group-hover:text-violet-200">
                {example.title}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
