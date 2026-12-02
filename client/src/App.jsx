import { useEffect, useState } from 'react';
import { FileText } from 'lucide-react';
import Header from './components/Header';
import PromptInput from './components/PromptInput';
import LoadingState from './components/LoadingState';
import FormPreview from './components/FormPreview';
import SubmissionResult from './components/SubmissionResult';
import {
  generateFormSchema,
  submitDynamicForm,
} from './services/api';
import {
  clearGeneratedFormStorage,
  loadGeneratedForm,
  saveGeneratedForm,
} from './utils/formStorage';

export default function App() {
  const [prompt, setPrompt] = useState('');
  const [generatedSchema, setGeneratedSchema] = useState(null);
  const [generationMeta, setGenerationMeta] = useState(null);
  const [submissionResult, setSubmissionResult] = useState(null);
  const [isGenerating, setIsGenerating] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [generateError, setGenerateError] = useState('');
  const [canUseDemoFallback, setCanUseDemoFallback] = useState(false);
  const [serverFieldErrors, setServerFieldErrors] = useState(null);
  const [formInstanceId, setFormInstanceId] = useState(0);

  useEffect(() => {
    const saved = loadGeneratedForm();
    if (saved) {
      setPrompt(saved.prompt);
      setGeneratedSchema(saved.schema);
      setGenerationMeta(saved.meta);
    }
  }, []);

  const handleGenerate = async ({ useDemoFallback = false } = {}) => {
    const trimmed = prompt.trim();
    if (trimmed.length < 3) {
      setGenerateError('Please enter a prompt describing the form you want to create.');
      setCanUseDemoFallback(false);
      return;
    }

    setIsGenerating(true);
    setGenerateError('');
    setCanUseDemoFallback(false);
    setSubmissionResult(null);
    setServerFieldErrors(null);

    try {
      const data = await generateFormSchema(trimmed, { useDemoFallback });
      const meta = {
        source: data.source,
        model: data.model,
        notice: data.notice,
      };
      setGeneratedSchema(data.schema);
      setGenerationMeta(meta);
      setFormInstanceId((id) => id + 1);
      saveGeneratedForm({
        prompt: trimmed,
        schema: data.schema,
        meta,
      });
    } catch (err) {
      setGenerateError(err.message || 'Failed to generate form.');
      setCanUseDemoFallback(Boolean(err.canUseDemoFallback));
    } finally {
      setIsGenerating(false);
    }
  };

  const handleFormSubmit = async (values) => {
    if (!generatedSchema) return;

    setIsSubmitting(true);
    setServerFieldErrors(null);

    try {
      const result = await submitDynamicForm(generatedSchema, values);
      setSubmissionResult(result);
    } catch (err) {
      if (err.fieldErrors) {
        setServerFieldErrors(err.fieldErrors);
      } else {
        setServerFieldErrors({
          _form: err.message || 'Failed to submit form.',
        });
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleFormReset = () => {
    setSubmissionResult(null);
    setServerFieldErrors(null);
  };

  const handleClearGeneratedForm = () => {
    clearGeneratedFormStorage();
    setPrompt('');
    setGeneratedSchema(null);
    setGenerationMeta(null);
    setSubmissionResult(null);
    setServerFieldErrors(null);
    setGenerateError('');
    setCanUseDemoFallback(false);
    setFormInstanceId((id) => id + 1);
  };

  const syncCustomizedSchema = (nextFields) => {
    if (!generatedSchema) return;
    const updatedSchema = {
      ...generatedSchema,
      fields: nextFields,
    };
    setGeneratedSchema(updatedSchema);
    setSubmissionResult(null);
    setServerFieldErrors(null);
    saveGeneratedForm({
      prompt,
      schema: updatedSchema,
      meta: generationMeta,
    });
  };

  const handleAddField = (newField) => {
    if (!generatedSchema) return;
    syncCustomizedSchema([...generatedSchema.fields, newField]);
  };

  const handleUpdateField = (originalName, updatedField) => {
    if (!generatedSchema) return;
    syncCustomizedSchema(
      generatedSchema.fields.map((field) =>
        field.name === originalName ? updatedField : field
      )
    );
  };

  const handleDeleteField = (fieldName) => {
    if (!generatedSchema) return;
    syncCustomizedSchema(
      generatedSchema.fields.filter((field) => field.name !== fieldName)
    );
  };

  return (
    <div className="min-h-screen bg-background text-foreground transition-colors">
      <Header />

      <main className="mx-auto max-w-4xl space-y-8 px-4 py-8 sm:px-6 sm:py-12 lg:px-8">
        <PromptInput
          prompt={prompt}
          onPromptChange={(val) => {
            setPrompt(val);
            if (generateError) setGenerateError('');
          }}
          onGenerate={() => handleGenerate({ useDemoFallback: false })}
          onUseDemoFallback={() => handleGenerate({ useDemoFallback: true })}
          isLoading={isGenerating}
          error={generateError}
          canUseDemoFallback={canUseDemoFallback}
        />

        {isGenerating && <LoadingState />}

        {!isGenerating && generatedSchema && (
          <FormPreview
            key={formInstanceId}
            schema={generatedSchema}
            generationMeta={generationMeta}
            onSubmit={handleFormSubmit}
            onReset={handleFormReset}
            onClearForm={handleClearGeneratedForm}
            onAddField={handleAddField}
            onUpdateField={handleUpdateField}
            onDeleteField={handleDeleteField}
            isSubmitting={isSubmitting}
            serverFieldErrors={serverFieldErrors}
          />
        )}

        {!isGenerating && !generatedSchema && (
          <div className="rounded-2xl border border-dashed border-border bg-card/60 p-10 text-center">
            <div className="mx-auto mb-3 flex h-11 w-11 items-center justify-center rounded-xl bg-muted text-muted-foreground">
              <FileText className="h-5 w-5" aria-hidden="true" />
            </div>
            <h2 className="text-sm font-semibold text-foreground">
              No form generated yet
            </h2>
            <p className="mt-1 text-xs text-muted-foreground">
              Enter a natural-language prompt above or click an example suggestion to preview your dynamic form.
            </p>
          </div>
        )}

        {submissionResult && <SubmissionResult result={submissionResult} />}
      </main>
    </div>
  );
}
