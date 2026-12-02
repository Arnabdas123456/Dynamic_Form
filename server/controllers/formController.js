import {
  GeneratePromptRequestSchema,
  SubmitFormRequestSchema,
  validateSubmissionValues,
} from '../validators/formSchema.js';
import {
  AIServiceError,
  generateDemoFallbackSchema,
  generateFormSchemaWithAI,
} from '../services/aiService.js';

export function getHealth(_req, res) {
  res.json({
    status: 'ok',
    service: 'FormGen AI Backend',
    geminiConfigured: Boolean(
      process.env.GEMINI_API_KEY &&
        process.env.GEMINI_API_KEY.trim() !== '' &&
        process.env.GEMINI_API_KEY.trim() !== 'your_gemini_api_key_here'
    ),
    timestamp: new Date().toISOString(),
  });
}

export async function generateForm(req, res) {
  const parsed = GeneratePromptRequestSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({
      error: parsed.error.issues[0]?.message || 'Invalid prompt request.',
      code: 'VALIDATION_ERROR',
    });
  }

  const { prompt, useDemoFallback } = parsed.data;

  if (useDemoFallback) {
    const fallbackResult = generateDemoFallbackSchema(prompt);
    return res.status(200).json(fallbackResult);
  }

  try {
    const result = await generateFormSchemaWithAI(prompt);
    return res.status(200).json(result);
  } catch (err) {
    if (err instanceof AIServiceError) {
      return res.status(err.statusCode).json({
        error: err.message,
        code: err.code,
        canUseDemoFallback: err.canUseDemoFallback,
      });
    }

    return res.status(500).json({
      error: 'An unexpected error occurred while generating the form.',
      code: 'INTERNAL_ERROR',
      canUseDemoFallback: true,
    });
  }
}

export function submitForm(req, res) {
  const parsed = SubmitFormRequestSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({
      error: parsed.error.issues[0]?.message || 'Invalid submission payload.',
      code: 'VALIDATION_ERROR',
    });
  }

  const { schema, values } = parsed.data;
  const validation = validateSubmissionValues(schema, values);

  if (!validation.valid) {
    return res.status(400).json({
      error: 'Please fix the validation errors before submitting.',
      code: 'SUBMISSION_VALIDATION_ERROR',
      fieldErrors: validation.fieldErrors,
    });
  }

  const submission = schema.fields.map((field) => {
    const rawValue = values[field.name];
    let normalizedValue = rawValue ?? '';
    if (typeof normalizedValue === 'string') {
      normalizedValue = normalizedValue.trim();
    }

    return {
      field_name: field.name,
      value: normalizedValue,
      tags: field.tags,
    };
  });

  return res.status(200).json({
    submission,
  });
}
