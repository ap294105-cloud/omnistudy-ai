# OmniStudy AI — Web Dashboard

React 19 + Vite web workspace for OmniStudy AI. It connects to the Flask + Gemini backend (or runs offline in Demo Mode) to turn study notes, PDFs, and microphone dictations into structured learning tools.

## Features & Components

| Component | File | Purpose |
| --- | --- | --- |
| Workspace Shell | `src/App.jsx` | Multi-notebook `localStorage` state, PDF drag-and-drop upload, voice dictation, Demo Mode toggle, and tab routing |
| Study Guide | `src/components/StudyGuide.jsx` | Executive summary, key concepts, takeaways, study tips, KaTeX math rendering, Text-to-Speech, print stylesheet, and mnemonic builder |
| Concept Mind Map | `src/components/MindMap.jsx` | Interactive SVG hierarchy with pan/zoom controls, node inspector drawer, and Deep Dive node expansion |
| Flashcards | `src/components/Flashcards.jsx` | 3D flip cards with SM-2 spaced repetition (`Due Today` filter and per-notebook review storage) |
| Practice Quiz | `src/components/Quiz.jsx` | Multiple-choice quizzes with instant answer explanations and final score summary |
| AI Tutor Chat | `src/components/Chat.jsx` | Context-aware Q&A tutor with markdown formatting |
| Concept Match Game | `src/components/MatchGame.jsx` | Timed term-to-definition matching grid |
| Essay Grader | `src/components/EssayGrader.jsx` | Rubric-based essay evaluation (Accuracy, Completeness, Clarity) with model answers |
| Focus Timer | `src/components/PomodoroTimer.jsx` | 25m Focus / 5m Short Break / 15m Long Break circular timer |
| LaTeX Renderer | `src/components/Latex.jsx` | Renders `$...$` inline and `$$...$$` block math via KaTeX loaded in `index.html` |

## Configuration

By default the dashboard communicates with the Flask API at `http://localhost:5000`. Override this with a `.env` file in `frontend/`:

```env
VITE_API_BASE=http://localhost:5000
```

If the backend is offline or no `GEMINI_API_KEY` is configured, enable **Demo Mode** in the header (or from the setup panel) to explore all tabs using `src/utils/mockData.js`.

## Scripts

```bash
npm install      # Install dependencies
npm run dev      # Start Vite dev server (http://localhost:5173)
npm run lint     # Run oxlint across src/
npm run build    # Build production bundle to dist/
npm run preview  # Preview production build locally
```
