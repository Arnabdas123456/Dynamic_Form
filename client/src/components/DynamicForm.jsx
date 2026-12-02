import { useEffect, useId, useRef, useState } from 'react';
import { Eye, EyeOff, RotateCcw, Send, AlertCircle, Loader2, Pencil, Trash2 } from 'lucide-react';

function buildInitialValues(fields) {
  const initial = {};
  for (const field of fields) {
    if (field.type === 'checkbox') {
      initial[field.name] = field.options?.length > 0 ? [] : false;
    } else {
      initial[field.name] = '';
    }
  }
  return initial;
}

function validateSingleField(field, value) {
  const isEmptyArray = Array.isArray(value) && value.length === 0;
  const isEmptyString = typeof value === 'string' && value.trim() === '';
  const isMissing = value === undefined || value === null || isEmptyString || isEmptyArray;

  if (field.required) {
    if (field.type === 'checkbox' && (!field.options || field.options.length === 0)) {
      if (value !== true) {
        return `${field.label} is required.`;
      }
    } else if (isMissing) {
      return `${field.label} is required.`;
    }
  }

  if (isMissing || value === false) {
    return '';
  }

  if (field.type === 'email') {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(String(value).trim())) {
      return 'Enter an email address in the format you@example.com.';
    }
  }

  if (field.type === 'number') {
    if (Number.isNaN(Number(value))) {
      return `${field.label} must be a valid number.`;
    }
  }

  if (field.type === 'tel') {
    const digits = String(value).replace(/\D/g, '');
    if (digits.length < 7 || digits.length > 15) {
      return 'Enter a valid phone number (7-15 digits).';
    }
  }

  return '';
}

function getAutocompleteHint(field) {
  const lower = `${field.name} ${field.label}`.toLowerCase();
  if (field.type === 'email') return 'email';
  if (field.type === 'tel') return 'tel';
  if (field.type === 'password') return 'current-password';
  if (lower.includes('name') && !lower.includes('company') && !lower.includes('college')) {
    return 'name';
  }
  if (lower.includes('company') || lower.includes('organization')) return 'organization';
  return undefined;
}

export default function DynamicForm({
  schema,
  onSubmit,
  onReset,
  onEditField,
  onDeleteField,
  isSubmitting = false,
  serverFieldErrors = null,
}) {
  const baseId = useId();
  const fieldRefs = useRef({});

  const [values, setValues] = useState(() => buildInitialValues(schema.fields));
  const [errors, setErrors] = useState({});
  const [touched, setTouched] = useState({});
  const [formBannerError, setFormBannerError] = useState('');
  const [visiblePasswords, setVisiblePasswords] = useState({});

  useEffect(() => {
    setValues((prev) => {
      const next = {};
      for (const field of schema.fields) {
        const existing = prev[field.name];
        const isMultiCheckbox = field.type === 'checkbox' && field.options?.length > 0;
        const isSingleCheckbox = field.type === 'checkbox' && (!field.options || field.options.length === 0);

        if (existing === undefined) {
          next[field.name] = isMultiCheckbox ? [] : isSingleCheckbox ? false : '';
        } else if (isMultiCheckbox) {
          const allowed = new Set(field.options.map((o) => o.value));
          next[field.name] = Array.isArray(existing)
            ? existing.filter((v) => allowed.has(v))
            : [];
        } else if (isSingleCheckbox) {
          next[field.name] = typeof existing === 'boolean' ? existing : false;
        } else if (field.type === 'select' || field.type === 'radio') {
          const allowed = new Set((field.options || []).map((o) => o.value));
          next[field.name] = allowed.has(String(existing)) ? existing : '';
        } else {
          next[field.name] = typeof existing === 'boolean' || Array.isArray(existing) ? '' : existing;
        }
      }
      return next;
    });

    const activeNames = new Set(schema.fields.map((f) => f.name));
    setErrors((prev) => {
      const next = {};
      for (const [k, v] of Object.entries(prev)) {
        if (activeNames.has(k)) next[k] = v;
      }
      return next;
    });
    setTouched((prev) => {
      const next = {};
      for (const [k, v] of Object.entries(prev)) {
        if (activeNames.has(k)) next[k] = v;
      }
      return next;
    });
    setFormBannerError('');
  }, [schema]);

  useEffect(() => {
    if (serverFieldErrors) {
      setErrors((prev) => ({ ...prev, ...serverFieldErrors }));
      if (serverFieldErrors._form) {
        setFormBannerError(serverFieldErrors._form);
      }
    }
  }, [serverFieldErrors]);

  const handleFieldChange = (field, nextValue) => {
    setValues((prev) => ({ ...prev, [field.name]: nextValue }));
    setFormBannerError('');

    if (errors[field.name]) {
      const msg = validateSingleField(field, nextValue);
      setErrors((prev) => {
        const updated = { ...prev };
        if (msg) updated[field.name] = msg;
        else delete updated[field.name];
        return updated;
      });
    }
  };

  const handleFieldBlur = (field) => {
    setTouched((prev) => ({ ...prev, [field.name]: true }));
    const currentValue = values[field.name];
    const hasContent =
      Array.isArray(currentValue)
        ? currentValue.length > 0
        : typeof currentValue === 'boolean'
          ? currentValue
          : String(currentValue ?? '').trim() !== '';

    if (hasContent || touched[field.name]) {
      const msg = validateSingleField(field, currentValue);
      setErrors((prev) => {
        const updated = { ...prev };
        if (msg) updated[field.name] = msg;
        else delete updated[field.name];
        return updated;
      });
    }
  };

  const handleMultiCheckboxToggle = (field, optionValue) => {
    const current = Array.isArray(values[field.name]) ? values[field.name] : [];
    const next = current.includes(optionValue)
      ? current.filter((v) => v !== optionValue)
      : [...current, optionValue];
    handleFieldChange(field, next);
  };

  const handleReset = () => {
    setValues(buildInitialValues(schema.fields));
    setErrors({});
    setTouched({});
    setFormBannerError('');
    setVisiblePasswords({});
    onReset?.();
  };

  const handleSubmit = (e) => {
    e.preventDefault();

    const nextErrors = {};
    let hasAnyValue = false;

    for (const field of schema.fields) {
      const val = values[field.name];
      const isNonEmpty =
        Array.isArray(val)
          ? val.length > 0
          : typeof val === 'boolean'
            ? val === true
            : String(val ?? '').trim() !== '';
      if (isNonEmpty) hasAnyValue = true;

      const msg = validateSingleField(field, val);
      if (msg) {
        nextErrors[field.name] = msg;
      }
    }

    if (!hasAnyValue && Object.keys(nextErrors).length === 0) {
      setFormBannerError('Please fill in at least one field before submitting.');
      const firstField = schema.fields[0];
      if (firstField && fieldRefs.current[firstField.name]) {
        fieldRefs.current[firstField.name].focus();
      }
      return;
    }

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      const firstInvalidField = schema.fields.find((f) => nextErrors[f.name]);
      if (firstInvalidField && fieldRefs.current[firstInvalidField.name]) {
        fieldRefs.current[firstInvalidField.name].focus();
      }
      return;
    }

    setErrors({});
    setFormBannerError('');
    onSubmit(values);
  };

  const renderInputControl = (field, inputId, errorId) => {
    const value = values[field.name] ?? '';
    const hasError = Boolean(errors[field.name]);
    const autocomplete = getAutocompleteHint(field);
    const sharedInputClasses = `w-full min-h-[44px] rounded-xl border bg-background px-3.5 py-2.5 text-foreground placeholder:text-muted-foreground transition-colors focus:outline-none focus:ring-3 ${hasError
        ? 'border-rose-500 bg-rose-50/40 focus:border-rose-600 focus:ring-rose-500/15 dark:bg-rose-950/30'
        : 'border-input focus:border-violet-600 focus:ring-violet-600/15'
      }`;

    switch (field.type) {
      case 'text':
      case 'email':
      case 'number':
      case 'tel':
      case 'date':
        return (
          <input
            ref={(el) => {
              fieldRefs.current[field.name] = el;
            }}
            id={inputId}
            name={field.name}
            type={field.type}
            value={value}
            placeholder={field.placeholder || ''}
            required={field.required}
            autoComplete={autocomplete}
            aria-invalid={hasError ? 'true' : 'false'}
            aria-describedby={hasError ? errorId : undefined}
            onChange={(e) => handleFieldChange(field, e.target.value)}
            onBlur={() => handleFieldBlur(field)}
            className={sharedInputClasses}
          />
        );

      case 'password': {
        const isShown = Boolean(visiblePasswords[field.name]);
        return (
          <div className="relative">
            <input
              ref={(el) => {
                fieldRefs.current[field.name] = el;
              }}
              id={inputId}
              name={field.name}
              type={isShown ? 'text' : 'password'}
              value={value}
              placeholder={field.placeholder || ''}
              required={field.required}
              autoComplete={autocomplete}
              aria-invalid={hasError ? 'true' : 'false'}
              aria-describedby={hasError ? errorId : undefined}
              onChange={(e) => handleFieldChange(field, e.target.value)}
              onBlur={() => handleFieldBlur(field)}
              className={`${sharedInputClasses} pr-11`}
            />
            <button
              type="button"
              aria-pressed={isShown}
              aria-label={isShown ? `Hide ${field.label}` : `Show ${field.label}`}
              onClick={() =>
                setVisiblePasswords((prev) => ({
                  ...prev,
                  [field.name]: !prev[field.name],
                }))
              }
              className="absolute inset-y-0 right-0 flex items-center px-3 text-muted-foreground hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring"
            >
              {isShown ? (
                <EyeOff className="h-4 w-4" aria-hidden="true" />
              ) : (
                <Eye className="h-4 w-4" aria-hidden="true" />
              )}
            </button>
          </div>
        );
      }

      case 'textarea':
        return (
          <textarea
            ref={(el) => {
              fieldRefs.current[field.name] = el;
            }}
            id={inputId}
            name={field.name}
            rows={3}
            value={value}
            placeholder={field.placeholder || ''}
            required={field.required}
            aria-invalid={hasError ? 'true' : 'false'}
            aria-describedby={hasError ? errorId : undefined}
            onChange={(e) => handleFieldChange(field, e.target.value)}
            onBlur={() => handleFieldBlur(field)}
            className={`${sharedInputClasses} resize-y`}
          />
        );

      case 'select':
        return (
          <select
            ref={(el) => {
              fieldRefs.current[field.name] = el;
            }}
            id={inputId}
            name={field.name}
            value={value}
            required={field.required}
            aria-invalid={hasError ? 'true' : 'false'}
            aria-describedby={hasError ? errorId : undefined}
            onChange={(e) => handleFieldChange(field, e.target.value)}
            onBlur={() => handleFieldBlur(field)}
            className={sharedInputClasses}
          >
            <option value="">
              {field.placeholder || `Select ${field.label}`}
            </option>
            {field.options?.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        );

      case 'radio':
        return (
          <div className="mt-1.5 space-y-2">
            {field.options?.map((option, idx) => {
              const optionId = `${inputId}-opt-${idx}`;
              return (
                <label
                  key={option.value}
                  htmlFor={optionId}
                  className="flex cursor-pointer items-center gap-2.5 rounded-lg border border-border px-3.5 py-2.5 text-sm text-foreground transition-colors hover:bg-muted/60 has-checked:border-violet-400 has-checked:bg-violet-50/50 dark:has-checked:border-violet-700 dark:has-checked:bg-violet-950/40"
                >
                  <input
                    ref={
                      idx === 0
                        ? (el) => {
                          fieldRefs.current[field.name] = el;
                        }
                        : undefined
                    }
                    id={optionId}
                    type="radio"
                    name={field.name}
                    value={option.value}
                    checked={value === option.value}
                    required={field.required}
                    onChange={(e) => handleFieldChange(field, e.target.value)}
                    className="h-4 w-4 accent-violet-600"
                  />
                  <span>{option.label}</span>
                </label>
              );
            })}
          </div>
        );

      case 'checkbox':
        if (field.options && field.options.length > 0) {
          const selectedValues = Array.isArray(value) ? value : [];
          return (
            <div className="mt-1.5 space-y-2">
              {field.options.map((option, idx) => {
                const optionId = `${inputId}-chk-${idx}`;
                return (
                  <label
                    key={option.value}
                    htmlFor={optionId}
                    className="flex cursor-pointer items-center gap-2.5 rounded-lg border border-border px-3.5 py-2.5 text-sm text-foreground transition-colors hover:bg-muted/60 has-checked:border-violet-400 has-checked:bg-violet-50/50 dark:has-checked:border-violet-700 dark:has-checked:bg-violet-950/40"
                  >
                    <input
                      ref={
                        idx === 0
                          ? (el) => {
                            fieldRefs.current[field.name] = el;
                          }
                          : undefined
                      }
                      id={optionId}
                      type="checkbox"
                      name={field.name}
                      value={option.value}
                      checked={selectedValues.includes(option.value)}
                      onChange={() => handleMultiCheckboxToggle(field, option.value)}
                      className="h-4 w-4 rounded accent-violet-600"
                    />
                    <span>{option.label}</span>
                  </label>
                );
              })}
            </div>
          );
        }

        return (
          <label
            htmlFor={inputId}
            className="flex cursor-pointer items-center gap-2.5 rounded-xl border border-border px-3.5 py-3 text-sm text-foreground transition-colors hover:bg-muted/60 has-checked:border-violet-400 has-checked:bg-violet-50/50 dark:has-checked:border-violet-700 dark:has-checked:bg-violet-950/40"
          >
            <input
              ref={(el) => {
                fieldRefs.current[field.name] = el;
              }}
              id={inputId}
              type="checkbox"
              name={field.name}
              checked={Boolean(value)}
              required={field.required}
              aria-invalid={hasError ? 'true' : 'false'}
              aria-describedby={hasError ? errorId : undefined}
              onChange={(e) => handleFieldChange(field, e.target.checked)}
              className="h-4 w-4 rounded accent-violet-600"
            />
            <span>
              {field.placeholder || field.label}
              {field.required && (
                <span className="ml-1 text-rose-600" aria-hidden="true">
                  *
                </span>
              )}
            </span>
          </label>
        );

      default:
        return (
          <div className="rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-xs text-amber-800">
            Unsupported field type: <code>{String(field.type)}</code>
          </div>
        );
    }
  };

  const renderFieldActions = (field) => {
    if (!onEditField && !onDeleteField) return null;
    return (
      <div className="flex items-center gap-1">
        {onEditField && (
          <button
            type="button"
            onClick={() => onEditField(field)}
            aria-label={`Edit ${field.label}`}
            title={`Edit ${field.label}`}
            className="rounded-lg p-1.5 text-muted-foreground transition-colors hover:bg-violet-50 hover:text-violet-600 focus-visible:outline-2 focus-visible:outline-ring dark:hover:bg-violet-950/60 dark:hover:text-violet-300"
          >
            <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        )}
        {onDeleteField && (
          <button
            type="button"
            onClick={() => onDeleteField(field)}
            aria-label={`Delete ${field.label}`}
            title={`Delete ${field.label}`}
            className="rounded-lg p-1.5 text-muted-foreground transition-colors hover:bg-rose-50 hover:text-rose-600 focus-visible:outline-2 focus-visible:outline-rose-600 dark:hover:bg-rose-950/50 dark:hover:text-rose-400"
          >
            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        )}
      </div>
    );
  };

  return (
    <form onSubmit={handleSubmit} noValidate aria-labelledby="generated-form-title">
      {formBannerError && (
        <div
          role="alert"
          className="mb-5 flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800 dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-200"
        >
          <AlertCircle className="h-4 w-4 shrink-0 text-rose-600 dark:text-rose-400" aria-hidden="true" />
          <span>{formBannerError}</span>
        </div>
      )}

      {schema.fields.length === 0 ? (
        <div className="rounded-xl border border-dashed border-border bg-muted/30 p-6 text-center text-sm text-muted-foreground">
          All fields have been removed. Click <span className="font-semibold text-foreground">Add Custom Field</span> above to add a field.
        </div>
      ) : (
        <div className="space-y-5">
          {schema.fields.map((field) => {
            const inputId = `${baseId}-${field.name}`;
            const errorId = `${inputId}-error`;
            const errorMessage = errors[field.name];
            const isGroup =
              field.type === 'radio' ||
              (field.type === 'checkbox' && field.options?.length > 0);
            const isSingleCheckbox =
              field.type === 'checkbox' && (!field.options || field.options.length === 0);

            if (isGroup) {
              return (
                <fieldset key={field.name} className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <legend className="text-sm font-medium text-foreground">
                      {field.label}
                      {field.required && (
                        <span className="ml-1 text-rose-600 dark:text-rose-400" aria-hidden="true">
                          *
                        </span>
                      )}
                    </legend>
                    {renderFieldActions(field)}
                  </div>
                  {renderInputControl(field, inputId, errorId)}
                  {errorMessage && (
                    <p
                      id={errorId}
                      className="flex items-center gap-1.5 text-xs font-medium text-rose-600 dark:text-rose-400"
                    >
                      <AlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                      <span>{errorMessage}</span>
                    </p>
                  )}
                </fieldset>
              );
            }

            return (
              <div key={field.name} className="space-y-1.5">
                {isSingleCheckbox ? (
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-medium text-foreground">
                      {field.label}
                    </span>
                    {renderFieldActions(field)}
                  </div>
                ) : (
                  <div className="flex items-center justify-between gap-2">
                    <label
                      htmlFor={inputId}
                      className="block text-sm font-medium text-foreground"
                    >
                      {field.label}
                      {field.required && (
                        <span className="ml-1 text-rose-600 dark:text-rose-400" aria-hidden="true">
                          *
                        </span>
                      )}
                    </label>
                    {renderFieldActions(field)}
                  </div>
                )}

                {renderInputControl(field, inputId, errorId)}

                {errorMessage && (
                  <p
                    id={errorId}
                    className="flex items-center gap-1.5 text-xs font-medium text-rose-600 dark:text-rose-400"
                  >
                    <AlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    <span>{errorMessage}</span>
                  </p>
                )}
              </div>
            );
          })}
        </div>
      )}

      <div className="mt-7 flex flex-wrap items-center justify-end gap-3 border-t border-border pt-5">
        <button
          type="button"
          onClick={handleReset}
          disabled={isSubmitting}
          className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl border border-input bg-card px-4 py-2.5 text-sm font-medium text-foreground transition-colors hover:bg-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:opacity-50"
        >
          <RotateCcw className="h-4 w-4" aria-hidden="true" />
          Reset
        </button>

        <button
          type="submit"
          disabled={isSubmitting}
          className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-violet-600 px-6 py-2.5 text-sm font-semibold text-white shadow-sm shadow-violet-200 transition-all hover:bg-violet-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-600 disabled:cursor-not-allowed disabled:opacity-65 dark:shadow-violet-950/50"
        >
          {isSubmitting ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              Submitting...
            </>
          ) : (
            <>
              <Send className="h-4 w-4" aria-hidden="true" />
              Submit Form
            </>
          )}
        </button>
      </div>
    </form>
  );
}
