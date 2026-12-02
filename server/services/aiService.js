import { GoogleGenAI } from '@google/genai';
import { FormSchema, SUPPORTED_FIELD_TYPES } from '../validators/formSchema.js';

const FORM_JSON_SCHEMA = {
  type: 'object',
  properties: {
    title: {
      type: 'string',
      description: 'Concise, professional title for the generated form',
    },
    description: {
      type: 'string',
      description: 'Short helpful description shown under the form title',
    },
    fields: {
      type: 'array',
      description: 'Ordered list of form fields',
      items: {
        type: 'object',
        properties: {
          name: {
            type: 'string',
            description: 'Unique lowercase snake_case identifier',
          },
          label: {
            type: 'string',
            description: 'Human-readable field label',
          },
          type: {
            type: 'string',
            enum: SUPPORTED_FIELD_TYPES,
            description: 'HTML/React input type',
          },
          placeholder: {
            type: 'string',
            description: 'Helpful input placeholder text',
          },
          required: {
            type: 'boolean',
            description: 'Whether the field is mandatory',
          },
          tags: {
            type: 'array',
            items: { type: 'string' },
            description: 'Relevant semantic metadata tags for analytics/CRM mapping',
          },
          options: {
            type: 'array',
            description: 'Options for select, radio, or multi-option checkbox fields; empty array otherwise',
            items: {
              type: 'object',
              properties: {
                label: { type: 'string' },
                value: { type: 'string' },
              },
              required: ['label', 'value'],
            },
          },
        },
        required: ['name', 'label', 'type', 'placeholder', 'required', 'tags', 'options'],
      },
    },
  },
  required: ['title', 'description', 'fields'],
};

const SYSTEM_INSTRUCTION = `You are FormGen AI, an expert UX designer and JSON schema architect.
Convert the user's natural-language form request into a clean, structured JSON form schema.

Rules:
1. Return valid JSON ONLY. Never wrap the output in Markdown code fences.
2. Generate unique field "name" values in lowercase snake_case (matching /^[a-z][a-z0-9_]*$/).
3. Choose the most appropriate "type" from: ${SUPPORTED_FIELD_TYPES.join(', ')}.
   - Use "email" for email addresses, "tel" for phone/mobile numbers, "date" for dates/DOB, "textarea" for long open-ended text (like pain points, comments, bio), "select" or "radio" for enumerated choices.
4. Assign 2-3 relevant lowercase metadata "tags" to EVERY field (e.g., ["personal", "identity"], ["contact", "communication"], ["professional", "license"], ["health", "dietary"], ["business", "organization"], ["academic", "education"]).
5. For "select" and "radio" fields, always provide realistic, well-structured "options" with { "label", "value" } (snake_case values). For other field types, return "options": [].
6. Mark essential identity/contact/core fields as "required": true, and optional preferences as "required": false.`;

function stripMarkdownFences(rawText) {
  return rawText
    .trim()
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim();
}

export class AIServiceError extends Error {
  constructor(message, { statusCode = 502, code = 'AI_SERVICE_ERROR', canUseDemoFallback = true } = {}) {
    super(message);
    this.name = 'AIServiceError';
    this.statusCode = statusCode;
    this.code = code;
    this.canUseDemoFallback = canUseDemoFallback;
  }
}

const DEFAULT_MODEL = 'gemini-3.8-flash';
const FALLBACK_MODEL = 'gemini-3.5-flash-lite';
const MAX_RETRIES = 2;
const BASE_BACKOFF_MS = 1000;

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function getErrorStatusCode(err) {
  const direct = err?.status ?? err?.statusCode ?? err?.response?.status;
  if (typeof direct === 'number') return direct;

  const message = String(err?.message || '');
  const match = message.match(/\b(400|401|403|404|429|500|502|503|504)\b/);
  if (match) return Number(match[1]);

  if (/RESOURCE_EXHAUSTED/i.test(message)) return 429;
  if (/UNAVAILABLE|high demand|overloaded/i.test(message)) return 503;
  return null;
}

function isTemporaryAvailabilityError(err) {
  const status = getErrorStatusCode(err);
  return status === 503 || status === 429;
}

function isAuthOrInvalidRequestError(err) {
  const status = getErrorStatusCode(err);
  if (status === 400 || status === 401 || status === 403 || status === 404) {
    return true;
  }
  const message = String(err?.message || '');
  return /API_KEY_INVALID|INVALID_ARGUMENT|PERMISSION_DENIED|UNAUTHENTICATED/i.test(message);
}

async function createInteractionWithRetry(ai, model, prompt) {
  let lastError;

  for (let attempt = 0; attempt <= MAX_RETRIES; attempt++) {
    try {
      const interaction = await ai.interactions.create(
        {
          model,
          system_instruction: SYSTEM_INSTRUCTION,
          input: `Generate a form schema for the following request:\n"${prompt}"`,
          response_format: {
            type: 'text',
            mime_type: 'application/json',
            schema: FORM_JSON_SCHEMA,
          },
          store: false,
        },
        { retries: { strategy: 'none' } }
      );

      return interaction?.output_text ?? '';
    } catch (err) {
      lastError = err;

      if (isAuthOrInvalidRequestError(err) || !isTemporaryAvailabilityError(err)) {
        throw err;
      }

      if (attempt < MAX_RETRIES) {
        const delayMs = BASE_BACKOFF_MS * 2 ** attempt;
        await sleep(delayMs);
      }
    }
  }

  throw lastError;
}

/**
 * Generates a validated form schema from a natural-language prompt using Gemini.
 */
export async function generateFormSchemaWithAI(prompt) {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey || apiKey === 'your_gemini_api_key_here') {
    throw new AIServiceError(
      'GEMINI_API_KEY is not configured in server/.env. Add a valid key or use the Local Demo Fallback to test.',
      { statusCode: 503, code: 'MISSING_API_KEY', canUseDemoFallback: true }
    );
  }

  const primaryModel = process.env.GEMINI_MODEL?.trim() || DEFAULT_MODEL;
  const ai = new GoogleGenAI({ apiKey });

  let activeModel = primaryModel;
  let rawOutput = '';

  try {
    rawOutput = await createInteractionWithRetry(ai, primaryModel, prompt);
  } catch (primaryErr) {
    if (
      isTemporaryAvailabilityError(primaryErr) &&
      primaryModel !== FALLBACK_MODEL
    ) {
      try {
        activeModel = FALLBACK_MODEL;
        rawOutput = await createInteractionWithRetry(ai, FALLBACK_MODEL, prompt);
      } catch (fallbackErr) {
        const status = getErrorStatusCode(fallbackErr);
        throw new AIServiceError(
          `Gemini API request failed (${primaryModel} & ${FALLBACK_MODEL}): ${fallbackErr?.message || 'Unknown error'}`,
          {
            statusCode: status === 503 || status === 429 ? status : 502,
            code: 'GEMINI_API_ERROR',
            canUseDemoFallback: true,
          }
        );
      }
    } else {
      const status = getErrorStatusCode(primaryErr);
      const httpStatus =
        status === 400 || status === 401 || status === 403 || status === 429 || status === 503
          ? status
          : 502;
      throw new AIServiceError(
        `Gemini API request failed: ${primaryErr?.message || 'Unknown error'}`,
        {
          statusCode: httpStatus,
          code: 'GEMINI_API_ERROR',
          canUseDemoFallback: !isAuthOrInvalidRequestError(primaryErr),
        }
      );
    }
  }

  if (!rawOutput) {
    throw new AIServiceError('Gemini returned an empty response.', {
      statusCode: 502,
      code: 'EMPTY_AI_RESPONSE',
      canUseDemoFallback: true,
    });
  }

  let parsedJson;
  try {
    parsedJson = JSON.parse(stripMarkdownFences(rawOutput));
  } catch {
    throw new AIServiceError(
      'Gemini returned invalid JSON that could not be parsed.',
      { statusCode: 502, code: 'INVALID_AI_JSON', canUseDemoFallback: true }
    );
  }

  const validation = FormSchema.safeParse(parsedJson);
  if (!validation.success) {
    const details = validation.error.issues
      .map((issue) => `${issue.path.join('.') || 'schema'}: ${issue.message}`)
      .join('; ');
    throw new AIServiceError(
      `AI response failed schema validation: ${details}`,
      { statusCode: 502, code: 'INVALID_AI_SCHEMA', canUseDemoFallback: true }
    );
  }

  return {
    schema: validation.data,
    source: 'gemini',
    model: activeModel,
  };
}

/**
 * Clearly identified local demo fallback for testing when Gemini API is unavailable.
 */
export function generateDemoFallbackSchema(prompt) {
  const lower = prompt.toLowerCase();

  let candidate;
  if (lower.includes('doctor') || lower.includes('medical license') || lower.includes('dietary')) {
    candidate = {
      title: 'Doctors Conference Registration',
      description: 'Register for the annual medical symposium and conference.',
      fields: [
        {
          name: 'full_name',
          label: 'Full Name',
          type: 'text',
          placeholder: 'Dr. Jane Doe',
          required: true,
          tags: ['personal', 'identity'],
          options: [],
        },
        {
          name: 'medical_license_number',
          label: 'Medical License Number',
          type: 'text',
          placeholder: 'e.g. MED12345',
          required: true,
          tags: ['professional', 'license'],
          options: [],
        },
        {
          name: 'email',
          label: 'Email Address',
          type: 'email',
          placeholder: 'doctor@hospital.org',
          required: true,
          tags: ['contact', 'communication'],
          options: [],
        },
        {
          name: 'dietary_restrictions',
          label: 'Dietary Restrictions',
          type: 'select',
          placeholder: 'Select dietary preference',
          required: false,
          tags: ['health', 'dietary'],
          options: [
            { label: 'Vegetarian', value: 'vegetarian' },
            { label: 'Non-Vegetarian', value: 'non_vegetarian' },
            { label: 'Vegan', value: 'vegan' },
            { label: 'Gluten-Free', value: 'gluten_free' },
            { label: 'No Restrictions', value: 'none' },
          ],
        },
      ],
    };
  } else if (lower.includes('fintech') || lower.includes('pain point') || lower.includes('company')) {
    candidate = {
      title: 'Fintech Conference Registration',
      description: 'Reserve your seat at the Global Fintech Summit.',
      fields: [
        {
          name: 'full_name',
          label: 'Full Name',
          type: 'text',
          placeholder: 'Enter your full name',
          required: true,
          tags: ['personal', 'identity'],
          options: [],
        },
        {
          name: 'mobile_number',
          label: 'Mobile Number',
          type: 'tel',
          placeholder: '+1 (555) 234-5678',
          required: true,
          tags: ['contact', 'mobile'],
          options: [],
        },
        {
          name: 'company_name',
          label: 'Company Name',
          type: 'text',
          placeholder: 'Acme FinTech Inc.',
          required: true,
          tags: ['business', 'organization'],
          options: [],
        },
        {
          name: 'business_pain_points',
          label: 'Business Pain Points',
          type: 'textarea',
          placeholder: 'Describe your key compliance, payments, or scaling challenges...',
          required: false,
          tags: ['business', 'insights'],
          options: [],
        },
      ],
    };
  } else if (lower.includes('student') || lower.includes('college') || lower.includes('department')) {
    candidate = {
      title: 'Student Registration Form',
      description: 'Complete your academic enrollment and student profile.',
      fields: [
        {
          name: 'full_name',
          label: 'Full Name',
          type: 'text',
          placeholder: 'Enter your full name',
          required: true,
          tags: ['personal', 'identity'],
          options: [],
        },
        {
          name: 'email',
          label: 'Email Address',
          type: 'email',
          placeholder: 'student@university.edu',
          required: true,
          tags: ['contact', 'communication'],
          options: [],
        },
        {
          name: 'college_name',
          label: 'College Name',
          type: 'text',
          placeholder: 'Enter your college or university',
          required: true,
          tags: ['academic', 'institution'],
          options: [],
        },
        {
          name: 'department',
          label: 'Department',
          type: 'select',
          placeholder: 'Select your department',
          required: true,
          tags: ['academic', 'department'],
          options: [
            { label: 'Computer Science', value: 'computer_science' },
            { label: 'Electrical Engineering', value: 'electrical_engineering' },
            { label: 'Business Administration', value: 'business_administration' },
            { label: 'Life Sciences', value: 'life_sciences' },
            { label: 'Other', value: 'other' },
          ],
        },
        {
          name: 'date_of_birth',
          label: 'Date of Birth',
          type: 'date',
          placeholder: '',
          required: true,
          tags: ['personal', 'demographics'],
          options: [],
        },
      ],
    };
  } else {
    candidate = {
      title: 'Custom Registration Form',
      description: 'Generated via Local Demo Fallback based on your prompt.',
      fields: [
        {
          name: 'full_name',
          label: 'Full Name',
          type: 'text',
          placeholder: 'Enter your full name',
          required: true,
          tags: ['personal', 'identity'],
          options: [],
        },
        {
          name: 'email',
          label: 'Email Address',
          type: 'email',
          placeholder: 'you@example.com',
          required: true,
          tags: ['contact', 'communication'],
          options: [],
        },
        {
          name: 'notes',
          label: 'Additional Details',
          type: 'textarea',
          placeholder: 'Share any relevant details...',
          required: false,
          tags: ['general', 'feedback'],
          options: [],
        },
      ],
    };
  }

  const validated = FormSchema.parse(candidate);
  return {
    schema: validated,
    source: 'demo-fallback',
    notice:
      'Generated using Local Demo Fallback (Gemini API key missing or unavailable).',
  };
}
