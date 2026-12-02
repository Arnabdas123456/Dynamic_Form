const STORAGE_KEY = 'formgen_ai_last_generated_v1';

function isValidField(field) {
  return (
    typeof field === 'object' &&
    field !== null &&
    typeof field.name === 'string' &&
    field.name.trim().length > 0 &&
    typeof field.label === 'string' &&
    field.label.trim().length > 0 &&
    typeof field.type === 'string' &&
    field.type.trim().length > 0 &&
    Array.isArray(field.tags)
  );
}

function isValidSchema(schema) {
  return (
    typeof schema === 'object' &&
    schema !== null &&
    typeof schema.title === 'string' &&
    schema.title.trim().length > 0 &&
    typeof schema.description === 'string' &&
    schema.description.trim().length > 0 &&
    Array.isArray(schema.fields) &&
    schema.fields.length > 0 &&
    schema.fields.every(isValidField)
  );
}

export function saveGeneratedForm({ prompt, schema, meta }) {
  if (typeof window === 'undefined' || !window.localStorage) return;
  if (typeof prompt !== 'string' || !isValidSchema(schema)) return;

  try {
    const payload = {
      prompt,
      schema,
      meta: meta && typeof meta === 'object' ? meta : null,
      savedAt: new Date().toISOString(),
    };
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
  } catch {
    // Ignore storage quota or privacy mode errors gracefully
  }
}

export function loadGeneratedForm() {
  if (typeof window === 'undefined' || !window.localStorage) return null;

  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;

    const parsed = JSON.parse(raw);
    if (
      typeof parsed !== 'object' ||
      parsed === null ||
      typeof parsed.prompt !== 'string' ||
      !isValidSchema(parsed.schema)
    ) {
      clearGeneratedFormStorage();
      return null;
    }

    return {
      prompt: parsed.prompt,
      schema: parsed.schema,
      meta: parsed.meta && typeof parsed.meta === 'object' ? parsed.meta : null,
    };
  } catch {
    clearGeneratedFormStorage();
    return null;
  }
}

export function clearGeneratedFormStorage() {
  if (typeof window === 'undefined' || !window.localStorage) return;

  try {
    window.localStorage.removeItem(STORAGE_KEY);
  } catch {
    // Ignore storage errors gracefully
  }
}
