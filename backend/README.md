# OmniStudy AI — Flask Backend

Python Flask REST API powering study material generation, contextual AI tutoring, PDF text extraction, audio transcription, essay grading, and mnemonic creation via Google Gemini (`gemini-2.5-flash`).

## Endpoints

| Endpoint | Method | Request Format | Description |
| --- | --- | --- | --- |
| `/api/config-status` | `GET` | — | Reports whether `GEMINI_API_KEY` is configured (`configured` / `missing_key`) |
| `/api/generate` | `POST` | JSON (`notes`, `type`) | Generates `mindmap`, `flashcards`, `guide`, `quiz`, or `all` with structural JSON validation |
| `/api/chat` | `POST` | JSON (`notes`, `messages`) | Answers student questions using `notes` and sanitized `messages` history |
| `/api/parse-pdf` | `POST` | `multipart/form-data` (`file`) | Extracts text from unlocked `.pdf` files via `pypdf`; rejects empty or corrupted PDFs with `400` |
| `/api/expand-concept` | `POST` | JSON (`notes`, `conceptId`, `conceptLabel`) | Generates sub-concept nodes and edges for mind map **Deep Dive** expansion |
| `/api/transcribe-audio` | `POST` | `multipart/form-data` (`file`) | Transcribes audio up to 20 MB into structured notes (infers MIME type from extension when generic) |
| `/api/grade-essay` | `POST` | JSON (`notes`, `essayQuestion`, `essayAnswer`) | Evaluates essay responses with accuracy, completeness, clarity scores, feedback, and model answer |
| `/api/generate-mnemonics` | `POST` | JSON (`notes`, `terms`) | Generates mnemonic acronyms, recall phrases, and explanations for `terms` |

## Configuration

Copy `.env.example` to `.env` inside `backend/` (or place `.env` in the repository root):

```env
GEMINI_API_KEY=your_gemini_api_key_here
PORT=5000
FLASK_DEBUG=false
```

Explicit process environment variables take precedence over `.env` files.

## Local Setup & Tests

```bash
python -m venv venv
# Windows: venv\Scripts\activate
# macOS / Linux: source venv/bin/activate
pip install -r requirements.txt
python app.py
```

Run the unit test suite (mocks Gemini calls so no API key is required):

```bash
python -m unittest discover -s tests -v
```
