# OmniStudy AI

OmniStudy AI is an AI-powered academic study suite built to turn raw lecture notes, PDFs, and voice dictations into structured study guides, interactive mind maps, spaced-repetition flashcard decks, practice quizzes, essay evaluations, and memory games.

---

## Architecture

This repository is organized as a multi-app workspace:

| Module | Stack | Purpose |
| --- | --- | --- |
| [`backend/`](./backend/README.md) | Python, Flask, `google-generativeai`, `pypdf` | REST API gateway powered by Gemini 2.5 Flash for study generation, chat tutoring, PDF text extraction, audio transcription, essay grading, and mnemonic creation |
| [`frontend/`](./frontend/README.md) | React 19, Vite, KaTeX, Lucide React | Dark-themed study workspace with multi-notebook storage, interactive SVG mind maps, SM-2 flashcards, quizzes, essay grader, match game, and Pomodoro timer |
| [`android-app/`](./android-app/README.md) | Kotlin, Jetpack Compose, Android WebView | Native Android companion wrapper connecting to the web workspace (`http://10.0.2.2:5173` on emulator) |
| [`portfolio/`](./portfolio/README.md) | React 19, React Three Fiber, GSAP, Lenis, Tailwind CSS | Interactive 3D developer portfolio showcasing OmniStudy AI and related projects |

---

## Core Features

- **Multi-Notebook Course Manager**: Scope notes, generated study materials, flashcard review schedules, and tutor chat history per notebook in `localStorage`.
- **Interactive Concept Mind Map**: Hierarchical SVG mind map with pan/zoom controls, node inspection drawer, and one-click **Deep Dive** branch expansion (`/api/expand-concept`).
- **Study Guide & Mnemonic Builder**: Executive summaries, key concepts, takeaways, study tips, KaTeX math rendering (`$...$` and `$$...$$`), browser Text-to-Speech, print-friendly layout (`@media print`), and AI mnemonic generation (`/api/generate-mnemonics`).
- **Spaced-Repetition Flashcards (SM-2)**: 3D flip cards with *Due Today* filtering, mastery intervals, and per-notebook progress tracking.
- **Practice Quiz**: Multiple-choice quizzes with instant feedback, answer explanations, and score summaries.
- **Contextual AI Tutor Chat**: Markdown-formatted Q&A tutor grounded in the active notebook's notes (`/api/chat`).
- **Self-Assessment Essay Grader**: Scores responses on **Accuracy**, **Completeness**, and **Clarity**, with written feedback, improvement recommendations, and a reference model answer (`/api/grade-essay`).
- **Concept Match Mini-Game**: Timed term-to-definition matching grid generated from key concepts.
- **PDF Upload & Voice Dictation**: Drag-and-drop PDF parsing via `pypdf` (`/api/parse-pdf`) and in-browser microphone dictation transcribed via Gemini (`/api/transcribe-audio`).
- **Pomodoro Focus Timer**: 25m Focus / 5m Short Break / 15m Long Break circular timer with completed session tracking.
- **Offline Demo Mode**: Built-in mock study package, essay grading, mnemonics, and tutor replies so the workspace can be explored without an API key or when quota-limited.

---

## Backend API Reference

| Endpoint | Method | Description |
| --- | --- | --- |
| `/api/config-status` | `GET` | Checks whether `GEMINI_API_KEY` is configured |
| `/api/generate` | `POST` | Generates `mindmap`, `flashcards`, `guide`, `quiz`, or `all` from `notes` |
| `/api/chat` | `POST` | Answers student questions using `notes` and `messages` history |
| `/api/parse-pdf` | `POST` | Extracts text from an uploaded `.pdf` file (`multipart/form-data`) |
| `/api/expand-concept` | `POST` | Generates sub-concept nodes/edges for a selected mind map node |
| `/api/transcribe-audio` | `POST` | Transcribes an uploaded audio recording into structured study notes |
| `/api/grade-essay` | `POST` | Evaluates `essayAnswer` against `essayQuestion` and `notes` |
| `/api/generate-mnemonics` | `POST` | Builds mnemonic acronyms and recall phrases for `terms` |

---

## Local Development Setup

### Prerequisites

- **Python 3.10+** (for `backend/`)
- **Node.js 20+** and **npm** (for `frontend/` and `portfolio/`)
- **Google Gemini API Key** from [Google AI Studio](https://aistudio.google.com/) (optional if using Demo Mode)
- **Android Studio / JDK 17** (optional, for `android-app/`)

### 1. Configure Environment Variables

Copy `backend/.env.example` to `.env` in the repository root or inside `backend/`:

```env
GEMINI_API_KEY=your_gemini_api_key_here
PORT=5000
FLASK_DEBUG=false
```

Optionally configure `frontend/.env` if the backend runs on a custom URL:

```env
VITE_API_BASE=http://localhost:5000
```

### 2. Run & Test the Flask Backend

```bash
cd backend
python -m venv venv
# Windows:
venv\Scripts\activate
# macOS / Linux:
# source venv/bin/activate

pip install -r requirements.txt
python app.py
```

The API server runs at `http://localhost:5000`. To run backend unit tests:

```bash
cd backend
python -m unittest discover -s tests -v
```

### 3. Run the React Frontend

```bash
cd frontend
npm install
npm run dev
```

Open `http://localhost:5173` in your browser.

### 4. Run the 3D Portfolio (Optional)

```bash
cd portfolio
npm install
npm run dev
```

### 5. Run the Android Companion App (Optional)

Open the `android-app/` directory in Android Studio and run on an emulator while the frontend dev server is running on port `5173` (`10.0.2.2:5173` maps to host `localhost:5173`).
