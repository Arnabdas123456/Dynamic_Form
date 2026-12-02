import { useEffect, useId, useRef, useState } from 'react';
import { Plus, Trash2, X, AlertCircle } from 'lucide-react';

const FIELD_TYPES = [
  { value: 'text', label: 'Text' },
  { value: 'email', label: 'Email' },
  { value: 'number', label: 'Number' },
  { value: 'tel', label: 'Telephone' },
  { value: 'date', label: 'Date' },
  { value: 'textarea', label: 'Textarea' },
  { value: 'select', label: 'Select (Dropdown)' },
  { value: 'checkbox', label: 'Checkbox' },
  { value: 'radio', label: 'Radio' },
];

export function toSnakeCase(str) {
  return String(str || '')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .replace(/^(\d)/, 'f_$1');
}

function parseTagsInput(raw) {
  return raw
    .split(',')
    .map((t) => t.trim().toLowerCase())
    .filter(Boolean);
}

export default function FieldEditorModal({
  isOpen,
  mode = 'add',
  initialField = null,
  existingFieldNames = [],
  onClose,
  onSave,
}) {
  const dialogRef = useRef(null);
  const titleId = useId();
  const labelId = useId();
  const nameId = useId();
  const typeId = useId();
  const placeholderId = useId();
  const tagsId = useId();

  const [label, setLabel] = useState('');
  const [name, setName] = useState('');
  const [nameManuallyEdited, setNameManuallyEdited] = useState(false);
  const [type, setType] = useState('text');
  const [placeholder, setPlaceholder] = useState('');
  const [required, setRequired] = useState(false);
  const [tagsText, setTagsText] = useState('');
  const [options, setOptions] = useState([]);
  const [newOptionLabel, setNewOptionLabel] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (isOpen) {
      if (mode === 'edit' && initialField) {
        setLabel(initialField.label || '');
        setName(initialField.name || '');
        setNameManuallyEdited(true);
        setType(initialField.type || 'text');
        setPlaceholder(initialField.placeholder || '');
        setRequired(Boolean(initialField.required));
        setTagsText((initialField.tags || []).join(', '));
        setOptions(
          Array.isArray(initialField.options)
            ? initialField.options.map((opt) => ({ ...opt }))
            : []
        );
      } else {
        setLabel('');
        setName('');
        setNameManuallyEdited(false);
        setType('text');
        setPlaceholder('');
        setRequired(false);
        setTagsText('custom');
        setOptions([]);
      }
      setNewOptionLabel('');
      setError('');

      if (!dialog.open) {
        dialog.showModal();
      }
    } else if (dialog.open) {
      dialog.close();
    }
  }, [isOpen, mode, initialField]);

  const handleDialogClose = () => {
    onClose();
  };

  const handleLabelChange = (val) => {
    setLabel(val);
    if (!nameManuallyEdited && mode === 'add') {
      setName(toSnakeCase(val));
    }
    if (error) setError('');
  };

  const handleAddOption = () => {
    const trimmed = newOptionLabel.trim();
    if (!trimmed) return;

    const parts = trimmed
      .split(',')
      .map((p) => p.trim())
      .filter(Boolean);

    const nextOptions = [...options];
    const existingValues = new Set(nextOptions.map((o) => o.value));

    for (const part of parts) {
      let val = toSnakeCase(part) || `option_${nextOptions.length + 1}`;
      if (existingValues.has(val)) {
        val = `${val}_${nextOptions.length + 1}`;
      }
      existingValues.add(val);
      nextOptions.push({ label: part, value: val });
    }

    setOptions(nextOptions);
    setNewOptionLabel('');
    if (error) setError('');
  };

  const handleRemoveOption = (index) => {
    setOptions((prev) => prev.filter((_, idx) => idx !== index));
  };

  const handleSubmit = (e) => {
    e.preventDefault();

    const trimmedLabel = label.trim();
    if (!trimmedLabel) {
      setError('Field label is required.');
      return;
    }

    const sanitizedName = toSnakeCase(name || trimmedLabel);
    if (!sanitizedName || !/^[a-z][a-z0-9_]*$/.test(sanitizedName)) {
      setError('Field name must be valid snake_case starting with a letter.');
      return;
    }

    const otherNames =
      mode === 'edit' && initialField
        ? existingFieldNames.filter((n) => n !== initialField.name)
        : existingFieldNames;

    if (otherNames.includes(sanitizedName)) {
      setError(`A field named "${sanitizedName}" already exists. Please choose a unique name.`);
      return;
    }

    const parsedTags = Array.from(new Set(parseTagsInput(tagsText)));
    const finalTags = parsedTags.length > 0 ? parsedTags : ['custom'];

    const needsOptions = type === 'select' || type === 'radio';
    if (needsOptions && options.length === 0) {
      setError(`Please add at least one option for ${type} fields.`);
      return;
    }

    const finalOptions =
      type === 'select' || type === 'radio' || type === 'checkbox'
        ? options
        : [];

    onSave({
      name: sanitizedName,
      label: trimmedLabel,
      type,
      placeholder: placeholder.trim(),
      required,
      tags: finalTags,
      options: finalOptions,
    });
  };

  const supportsOptions = type === 'select' || type === 'radio' || type === 'checkbox';
  const availableTypes =
    mode === 'edit' && initialField?.type === 'password'
      ? [...FIELD_TYPES, { value: 'password', label: 'Password' }]
      : FIELD_TYPES;

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      onClose={handleDialogClose}
      className="m-auto w-[calc(100%-2rem)] max-w-lg rounded-2xl border border-border bg-card p-0 text-foreground shadow-2xl"
    >
      <div className="flex items-center justify-between border-b border-border px-6 py-4">
        <h1 id={titleId} className="text-lg font-bold text-foreground">
          {mode === 'edit' ? 'Edit Form Field' : 'Add Custom Field'}
        </h1>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close modal"
          className="rounded-lg p-1.5 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring"
        >
          <X className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>

      <form onSubmit={handleSubmit} className="space-y-4 p-6" noValidate>
        {error && (
          <div
            role="alert"
            className="flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-800 dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-200"
          >
            <AlertCircle className="h-4 w-4 shrink-0 text-rose-600 dark:text-rose-400" aria-hidden="true" />
            <span>{error}</span>
          </div>
        )}

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <label htmlFor={labelId} className="block text-xs font-semibold text-foreground">
              Field Label <span className="text-rose-600">*</span>
            </label>
            <input
              id={labelId}
              type="text"
              autoFocus
              value={label}
              onChange={(e) => handleLabelChange(e.target.value)}
              placeholder="e.g., Department"
              className="w-full min-h-[40px] rounded-xl border border-input bg-background px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground focus:border-violet-600 focus:outline-none focus:ring-3 focus:ring-violet-600/15"
            />
          </div>

          <div className="space-y-1.5">
            <label htmlFor={nameId} className="block text-xs font-semibold text-foreground">
              Field Name (snake_case)
            </label>
            <input
              id={nameId}
              type="text"
              value={name}
              onChange={(e) => {
                setNameManuallyEdited(true);
                setName(e.target.value);
              }}
              placeholder="e.g., department"
              className="w-full min-h-[40px] rounded-xl border border-input bg-background px-3 py-2 font-mono text-sm text-foreground placeholder:text-muted-foreground focus:border-violet-600 focus:outline-none focus:ring-3 focus:ring-violet-600/15"
            />
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <label htmlFor={typeId} className="block text-xs font-semibold text-foreground">
              Input Type
            </label>
            <select
              id={typeId}
              value={type}
              onChange={(e) => {
                setType(e.target.value);
                if (error) setError('');
              }}
              className="w-full min-h-[40px] rounded-xl border border-input bg-background px-3 py-2 text-sm text-foreground focus:border-violet-600 focus:outline-none focus:ring-3 focus:ring-violet-600/15"
            >
              {availableTypes.map((t) => (
                <option key={t.value} value={t.value}>
                  {t.label}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1.5">
            <label htmlFor={placeholderId} className="block text-xs font-semibold text-foreground">
              Placeholder
            </label>
            <input
              id={placeholderId}
              type="text"
              value={placeholder}
              onChange={(e) => setPlaceholder(e.target.value)}
              placeholder="e.g., Select your department"
              className="w-full min-h-[40px] rounded-xl border border-input bg-background px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground focus:border-violet-600 focus:outline-none focus:ring-3 focus:ring-violet-600/15"
            />
          </div>
        </div>

        <div className="space-y-1.5">
          <label htmlFor={tagsId} className="block text-xs font-semibold text-foreground">
            Metadata Tags (comma-separated)
          </label>
          <input
            id={tagsId}
            type="text"
            value={tagsText}
            onChange={(e) => setTagsText(e.target.value)}
            placeholder="e.g., education, department"
            className="w-full min-h-[40px] rounded-xl border border-input bg-background px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground focus:border-violet-600 focus:outline-none focus:ring-3 focus:ring-violet-600/15"
          />
        </div>

        {supportsOptions && (
          <div className="space-y-2.5 rounded-xl border border-border bg-muted/40 p-3.5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-foreground">
                Options {type !== 'checkbox' && <span className="text-rose-600">*</span>}
              </span>
              <span className="text-[11px] text-muted-foreground">
                Tip: comma-separate to add multiple
              </span>
            </div>

            <div className="flex gap-2">
              <input
                type="text"
                value={newOptionLabel}
                onChange={(e) => setNewOptionLabel(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    handleAddOption();
                  }
                }}
                placeholder="e.g., CSE, IT, ECE, Mechanical"
                aria-label="New option label"
                className="flex-1 min-h-[38px] rounded-lg border border-input bg-background px-3 py-1.5 text-sm text-foreground placeholder:text-muted-foreground focus:border-violet-600 focus:outline-none"
              />
              <button
                type="button"
                onClick={handleAddOption}
                className="inline-flex items-center gap-1 rounded-lg bg-violet-600 px-3 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-violet-700"
              >
                <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                Add
              </button>
            </div>

            {options.length > 0 && (
              <ul className="max-h-36 space-y-1.5 overflow-y-auto pt-1">
                {options.map((opt, index) => (
                  <li
                    key={`${opt.value}-${index}`}
                    className="flex items-center justify-between rounded-lg border border-border bg-card px-3 py-1.5 text-xs"
                  >
                    <span className="font-medium text-foreground">
                      {opt.label}{' '}
                      <span className="font-mono text-muted-foreground">
                        ({opt.value})
                      </span>
                    </span>
                    <button
                      type="button"
                      onClick={() => handleRemoveOption(index)}
                      aria-label={`Remove option ${opt.label}`}
                      className="rounded p-1 text-muted-foreground transition-colors hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-950/50 dark:hover:text-rose-400"
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}

        <label className="flex cursor-pointer items-center gap-2.5 rounded-xl border border-border bg-muted/30 px-3.5 py-2.5 text-sm text-foreground">
          <input
            type="checkbox"
            checked={required}
            onChange={(e) => setRequired(e.target.checked)}
            className="h-4 w-4 rounded accent-violet-600"
          />
          <span className="font-medium">Required field</span>
        </label>

        <div className="flex items-center justify-end gap-2.5 border-t border-border pt-4">
          <button
            type="button"
            onClick={onClose}
            className="inline-flex min-h-[40px] items-center justify-center rounded-xl border border-input bg-card px-4 py-2 text-sm font-medium text-foreground transition-colors hover:bg-muted"
          >
            Cancel
          </button>
          <button
            type="submit"
            className="inline-flex min-h-[40px] items-center justify-center rounded-xl bg-violet-600 px-5 py-2 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-violet-700"
          >
            Save Field
          </button>
        </div>
      </form>
    </dialog>
  );
}
