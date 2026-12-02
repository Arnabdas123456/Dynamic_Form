const API_BASE = import.meta.env.VITE_API_URL || '/api';

async function parseJsonResponse(response) {
  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    const error = new Error(data.error || `Request failed with status ${response.status}`);
    error.status = response.status;
    error.code = data.code;
    error.canUseDemoFallback = Boolean(data.canUseDemoFallback);
    error.fieldErrors = data.fieldErrors || null;
    throw error;
  }
  return data;
}

export async function checkHealth() {
  const response = await fetch(`${API_BASE}/health`);
  return parseJsonResponse(response);
}

export async function generateFormSchema(prompt, { useDemoFallback = false } = {}) {
  const response = await fetch(`${API_BASE}/generate`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ prompt, useDemoFallback }),
  });
  return parseJsonResponse(response);
}

export async function submitDynamicForm(schema, values) {
  const response = await fetch(`${API_BASE}/submit`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ schema, values }),
  });
  return parseJsonResponse(response);
}
