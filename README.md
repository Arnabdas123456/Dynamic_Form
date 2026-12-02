# FormGen AI — AI-Powered Dynamic Form Generator

FormGen AI is a full-stack Generative UI web application where a user can describe any form in natural language, generate a Zod-validated JSON schema using Google's Gemini API (`@google/genai`), dynamically render an accessible React form, and submit values to produce a metadata-tagged JSON payload.

## Tech Stack

- **Frontend:** React.js (Vite), JavaScript, Tailwind CSS v4, Lucide React
- **Backend:** Node.js, Express.js
- **AI Integration:** Google Gemini API via the official `@google/genai` SDK (`gemini-3.8-flash`, with `gemini-3.5-flash-lite` fallback on temporary unavailability)
- **Validation:** Zod

## Project Structure

```text
Dynamic_form/
├── client/                     # React + Vite frontend
│   ├── src/
│   │   ├── components/
│   │   │   ├── DynamicForm.jsx      # Schema-driven reusable form renderer (10 input types)
│   │   │   ├── ExamplePrompts.jsx   # Quick-select prompt suggestions
│   │   │   ├── FormPreview.jsx      # Preview card + JSON schema inspector
│   │   │   ├── Header.jsx           # App header & backend status
│   │   │   ├── LoadingState.jsx     # Generation loading skeleton
│   │   │   ├── PromptInput.jsx      # Natural language prompt input & error handling
│   │   │   └── SubmissionResult.jsx # Mapped JSON output + Copy JSON button
│   │   ├── services/
│   │   │   └── api.js               # Backend API client
│   │   ├── App.jsx
│   │   ├── index.css
│   │   └── main.jsx
│   ├── index.html
│   ├── package.json
│   └── vite.config.js
├── server/                     # Express.js backend
│   ├── controllers/
│   │   └── formController.js        # Request validation & response formatting
│   ├── routes/
│   │   └── formRoutes.js            # /api/health, /api/generate, /api/submit
│   ├── services/
│   │   └── aiService.js             # @google/genai integration + Local Demo Fallback
│   ├── validators/
│   │   └── formSchema.js            # Zod schemas & submission validation
│   ├── .env.example
│   ├── index.js
│   └── package.json
└── README.md
```

## Setup & Installation

### 1. Configure Environment Variables

Copy `server/.env.example` to `server/.env` and add your Gemini API key:

```bash
cp server/.env.example server/.env
```

Edit `server/.env`:

```env
PORT=5000
GEMINI_API_KEY=your_actual_gemini_api_key
GEMINI_MODEL=gemini-3.8-flash
CLIENT_ORIGIN=http://localhost:5173
```

> **Note:** If `GEMINI_API_KEY` is not configured or the Gemini API is unavailable, the UI displays a clear error and offers a **Local Demo Fallback** button so you can still test the full form-rendering and metadata-mapping pipeline.

### 2. Install Dependencies

```bash
# Backend
cd server
npm install

# Frontend
cd ../client
npm install
```

### 3. Run the Application Locally

Start the backend server (port `5000`):

```bash
cd server
npm run dev
```

In a second terminal, start the frontend dev server (port `5173`):

```bash
cd client
npm run dev
```

Open `http://localhost:5173` in your browser.

## API Endpoints

- `GET /api/health` — Returns backend health status and whether `GEMINI_API_KEY` is configured.
- `POST /api/generate` — Accepts `{ "prompt": "..." }` (and optional `"useDemoFallback": true`), calls Gemini, validates the JSON schema with Zod, and returns `{ "schema": ..., "source": "gemini" | "demo-fallback" }`.
- `POST /api/submit` — Accepts `{ "schema": ..., "values": ... }`, validates the submission against the schema, and returns `{ "submission": [ { "field_name": "...", "value": "...", "tags": [...] } ] }`.

## Supported Field Types

`DynamicForm` dynamically renders:
- `text`, `email`, `number`, `tel`, `password` (with show/hide toggle), `date`
- `textarea`, `select`, `radio`, `checkbox` (single boolean or multi-select)
