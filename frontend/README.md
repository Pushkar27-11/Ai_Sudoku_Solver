# AI Sudoku Solver Frontend

Premium React + Vite interface for editing Sudoku puzzles, solving them through the FastAPI backend, visualizing the search process, comparing algorithms, and tracking performance telemetry.

## Tech Stack

- React + Vite for the application shell
- TailwindCSS for responsive glassmorphism styling
- Framer Motion for smooth UI and visualization animations
- Lucide React for consistent icons
- Browser localStorage for theme, puzzle, settings, and saved-board persistence

## Setup

```bash
cd frontend
npm install
npm run dev
```

The dev server runs on `http://localhost:5173` by default.

Create a `.env` file when the backend is not running on the default URL:

```bash
VITE_API_BASE_URL=http://localhost:8000
```

## Backend API

The UI expects these FastAPI endpoints:

- `POST /api/solve`
- `POST /api/generate`
- `POST /api/validate`
- `POST /api/compare`
- `GET /api/metrics`

The request payload uses a 9x9 `board` array with `0` for empty cells. Supported algorithms are `basic_backtracking`, `mrv`, `forward_checking`, and `greedy_constraint`.

## Architecture

```text
src/
  animations/      Page-level animation variants
  components/      Reusable UI, layout, board, dashboard, and home sections
  context/         Sudoku state, theme state, persistence, saved puzzles
  hooks/           Solver orchestration, localStorage, sound, visualization
  pages/           Home dashboard composition
  services/        API client and backend error handling
  utils/           Board helpers, PNG export, visualization trace builder
```

## Main Components

- `Home.jsx` composes the complete solver dashboard.
- `SudokuBoard.jsx` renders the accessible 9x9 editable grid with keyboard navigation and invalid move highlighting.
- `AIControlPanel.jsx` contains solve, generate, compare, reset, pause, resume, save, and export controls.
- `SudokuVisualizationControls.jsx` drives step-by-step playback, speed, progress, pause/resume, and manual stepping.
- `PerformanceDashboard.jsx` displays animated counters for nodes, time, memory, backtracking, efficiency, and complexity.
- `AlgorithmComparisonPanel.jsx` renders algorithm statistics and comparison bars.
- `PuzzleTools.jsx` handles saved puzzles, sample loading, and sound effects.
- `HeroSection.jsx` provides the premium home hero with animated Sudoku background and feature cards.

## Features

- 9x9 responsive Sudoku grid
- Arrow-key navigation and numeric entry
- Live conflict detection for rows, columns, and 3x3 boxes
- Solve instantly through the backend
- Local step-by-step visualization with current cell, peers, decisions, placements, dead ends, and backtracking
- Speed slider powered by `requestAnimationFrame`
- Algorithm comparison dashboard
- Animated performance metrics
- Dark/light mode
- Save and load puzzles from localStorage
- Export the visible puzzle as PNG
- Sound effects toggle
- Responsive glassmorphism UI

## Production Build

```bash
npm run build
npm run preview
```

The compiled assets are emitted to `dist/`.

## Deploying to Vercel

1. Import the repository in Vercel.
2. Set the project root to `frontend`.
3. Use `npm install` as the install command.
4. Use `npm run build` as the build command.
5. Set the output directory to `dist`.
6. Add `VITE_API_BASE_URL` in Vercel Environment Variables with your deployed FastAPI backend URL.
7. Deploy.

## Notes for Beginners

Most user-facing state lives in `SudokuContext.jsx`: the active board, selected algorithm, difficulty, sound setting, and saved puzzles. Backend calls are grouped in `services/apiClient.js`, while `useSudokuSolver.js` turns those calls into UI-friendly loading, error, result, comparison, and metrics state. The visualization is intentionally local so playback remains smooth even when the backend is busy.
