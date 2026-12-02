import { useState } from 'react';
import { Code2, FlaskConical, Plus, Trash2 } from 'lucide-react';
import DynamicForm from './DynamicForm';
import FieldEditorModal from './FieldEditorModal';
import DeleteConfirmModal from './DeleteConfirmModal';

export default function FormPreview({
  schema,
  generationMeta,
  onSubmit,
  onReset,
  onClearForm,
  onAddField,
  onUpdateField,
  onDeleteField,
  isSubmitting,
  serverFieldErrors,
}) {
  const [showSchema, setShowSchema] = useState(false);
  const [editorState, setEditorState] = useState({
    isOpen: false,
    mode: 'add',
    field: null,
  });
  const [fieldToDelete, setFieldToDelete] = useState(null);

  const isDemoFallback = generationMeta?.source === 'demo-fallback';
  const existingFieldNames = schema.fields.map((f) => f.name);

  const handleOpenAdd = () => {
    setEditorState({ isOpen: true, mode: 'add', field: null });
  };

  const handleOpenEdit = (field) => {
    setEditorState({ isOpen: true, mode: 'edit', field });
  };

  const handleCloseEditor = () => {
    setEditorState({ isOpen: false, mode: 'add', field: null });
  };

  const handleSaveField = (fieldData) => {
    if (editorState.mode === 'edit' && editorState.field) {
      onUpdateField(editorState.field.name, fieldData);
    } else {
      onAddField(fieldData);
    }
    handleCloseEditor();
  };

  const handleConfirmDelete = () => {
    if (fieldToDelete) {
      onDeleteField(fieldToDelete.name);
      setFieldToDelete(null);
    }
  };

  return (
    <section
      id="form-preview"
      aria-labelledby="generated-form-title"
      className="rounded-2xl border border-border bg-card p-6 shadow-sm sm:p-8"
    >
      <div className="mb-6 flex flex-wrap items-start justify-between gap-3 border-b border-border pb-5">
        <div>
          {isDemoFallback && (
            <div className="mb-2">
              <span className="inline-flex items-center gap-1 rounded-full border border-amber-200 bg-amber-50 px-2.5 py-0.5 text-xs font-semibold text-amber-800 dark:border-amber-800 dark:bg-amber-950/60 dark:text-amber-300">
                <FlaskConical className="h-3 w-3" aria-hidden="true" />
                Local Demo Fallback
              </span>
            </div>
          )}

          <h2
            id="generated-form-title"
            className="text-xl font-bold tracking-tight text-foreground sm:text-2xl"
          >
            {schema.title}
          </h2>
          <p className="mt-1 text-sm text-muted-foreground">{schema.description}</p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleOpenAdd}
            className="inline-flex items-center gap-1.5 rounded-lg bg-violet-600 px-3 py-1.5 text-xs font-semibold text-white shadow-xs transition-colors hover:bg-violet-700 focus-visible:outline-2 focus-visible:outline-violet-600"
          >
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            Add Custom Field
          </button>

          <button
            type="button"
            onClick={() => setShowSchema((prev) => !prev)}
            aria-expanded={showSchema}
            className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-muted/60 px-3 py-1.5 text-xs font-medium text-foreground transition-colors hover:bg-muted focus-visible:outline-2 focus-visible:outline-ring"
          >
            <Code2 className="h-3.5 w-3.5" aria-hidden="true" />
            {showSchema ? 'Hide Schema' : 'Inspect JSON Schema'}
          </button>

          <button
            type="button"
            onClick={onClearForm}
            className="inline-flex items-center gap-1.5 rounded-lg border border-rose-200 bg-rose-50/70 px-3 py-1.5 text-xs font-medium text-rose-700 transition-colors hover:bg-rose-100 focus-visible:outline-2 focus-visible:outline-rose-600 dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-300 dark:hover:bg-rose-950/70"
          >
            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
            Clear Generated Form
          </button>
        </div>
      </div>

      {isDemoFallback && generationMeta?.notice && (
        <div className="mb-5 rounded-xl border border-amber-200 bg-amber-50/70 px-4 py-2.5 text-xs text-amber-900 dark:border-amber-900/60 dark:bg-amber-950/40 dark:text-amber-200">
          {generationMeta.notice}
        </div>
      )}

      {showSchema && (
        <div className="mb-6 overflow-hidden rounded-xl border border-border bg-slate-900 dark:bg-zinc-950">
          <div className="flex items-center justify-between border-b border-slate-800 px-4 py-2 text-xs font-medium text-slate-400">
            <span>Generated JSON Schema ({schema.fields.length} fields)</span>
          </div>
          <pre className="max-h-72 overflow-auto p-4 text-xs leading-relaxed text-slate-100">
            {JSON.stringify(schema, null, 2)}
          </pre>
        </div>
      )}

      <DynamicForm
        schema={schema}
        onSubmit={onSubmit}
        onReset={onReset}
        onEditField={handleOpenEdit}
        onDeleteField={(field) => setFieldToDelete(field)}
        isSubmitting={isSubmitting}
        serverFieldErrors={serverFieldErrors}
      />

      <FieldEditorModal
        isOpen={editorState.isOpen}
        mode={editorState.mode}
        initialField={editorState.field}
        existingFieldNames={existingFieldNames}
        onClose={handleCloseEditor}
        onSave={handleSaveField}
      />

      <DeleteConfirmModal
        isOpen={Boolean(fieldToDelete)}
        field={fieldToDelete}
        onCancel={() => setFieldToDelete(null)}
        onConfirm={handleConfirmDelete}
      />
    </section>
  );
}
