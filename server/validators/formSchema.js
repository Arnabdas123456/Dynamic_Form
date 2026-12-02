import { z } from 'zod';

export const SUPPORTED_FIELD_TYPES = [
  'text',
  'email',
  'number',
  'tel',
  'password',
  'date',
  'textarea',
  'select',
  'checkbox',
  'radio',
];

export const FieldOptionSchema = z.object({
  label: z.string().trim().min(1, 'Option label cannot be empty'),
  value: z.string().trim().min(1, 'Option value cannot be empty'),
});

export const FormFieldSchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(1, 'Field name is required')
      .regex(
        /^[a-z][a-z0-9_]*$/,
        'Field name must be lowercase snake_case starting with a letter'
      ),
    label: z.string().trim().min(1, 'Field label is required'),
    type: z.enum(SUPPORTED_FIELD_TYPES),
    placeholder: z.string().optional().default(''),
    required: z.boolean().optional().default(false),
    tags: z
      .array(z.string().trim().min(1))
      .min(1, 'At least one metadata tag is required'),
    options: z.array(FieldOptionSchema).optional().default([]),
  })
  .superRefine((field, ctx) => {
    if (
      (field.type === 'select' || field.type === 'radio') &&
      (!field.options || field.options.length === 0)
    ) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: `Field "${field.name}" of type "${field.type}" must include at least one option`,
        path: ['options'],
      });
    }
  });

export const FormSchema = z
  .object({
    title: z.string().trim().min(1, 'Form title is required'),
    description: z.string().trim().min(1, 'Form description is required'),
    fields: z
      .array(FormFieldSchema)
      .min(1, 'Form must contain at least one field'),
  })
  .superRefine((form, ctx) => {
    const seenNames = new Set();
    form.fields.forEach((field, index) => {
      if (seenNames.has(field.name)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: `Duplicate field name "${field.name}"`,
          path: ['fields', index, 'name'],
        });
      }
      seenNames.add(field.name);
    });
  });

export const GeneratePromptRequestSchema = z.object({
  prompt: z
    .string({ required_error: 'Prompt is required' })
    .trim()
    .min(3, 'Please enter a descriptive prompt (at least 3 characters)')
    .max(2000, 'Prompt is too long (maximum 2000 characters)'),
  useDemoFallback: z.boolean().optional().default(false),
});

export const SubmitFormRequestSchema = z.object({
  schema: FormSchema,
  values: z
    .record(z.string(), z.unknown())
    .refine((val) => Object.keys(val).length > 0, {
      message: 'Submission cannot be empty',
    }),
});

/**
 * Validates submitted values against the generated FormSchema.
 * Returns { valid: true } or { valid: false, fieldErrors: Record<string, string> }.
 */
export function validateSubmissionValues(schema, values) {
  const fieldErrors = {};
  let hasAnyValue = false;

  for (const field of schema.fields) {
    const rawValue = values?.[field.name];
    const isEmptyArray = Array.isArray(rawValue) && rawValue.length === 0;
    const isEmptyString =
      typeof rawValue === 'string' && rawValue.trim() === '';
    const isMissing =
      rawValue === undefined ||
      rawValue === null ||
      isEmptyString ||
      isEmptyArray;

    if (!isMissing && rawValue !== false) {
      hasAnyValue = true;
    }

    if (field.required) {
      if (field.type === 'checkbox' && (!field.options || field.options.length === 0)) {
        if (rawValue !== true) {
          fieldErrors[field.name] = `${field.label} is required.`;
          continue;
        }
      } else if (isMissing) {
        fieldErrors[field.name] = `${field.label} is required.`;
        continue;
      }
    }

    if (isMissing) {
      continue;
    }

    if (field.type === 'email' && typeof rawValue === 'string') {
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!emailRegex.test(rawValue.trim())) {
        fieldErrors[field.name] = 'Please enter a valid email address.';
      }
    }

    if (field.type === 'number') {
      const num = Number(rawValue);
      if (Number.isNaN(num)) {
        fieldErrors[field.name] = `${field.label} must be a valid number.`;
      }
    }

    if (field.type === 'tel' && typeof rawValue === 'string') {
      const digits = rawValue.replace(/\D/g, '');
      if (digits.length < 7 || digits.length > 15) {
        fieldErrors[field.name] = 'Please enter a valid phone number.';
      }
    }

    if (
      (field.type === 'select' || field.type === 'radio') &&
      field.options?.length > 0
    ) {
      const allowed = new Set(field.options.map((opt) => opt.value));
      if (!allowed.has(String(rawValue))) {
        fieldErrors[field.name] = `Please select a valid option for ${field.label}.`;
      }
    }
  }

  if (!hasAnyValue && Object.keys(fieldErrors).length === 0) {
    return {
      valid: false,
      fieldErrors: {
        _form: 'Please fill in at least one field before submitting.',
      },
    };
  }

  return {
    valid: Object.keys(fieldErrors).length === 0,
    fieldErrors,
  };
}
