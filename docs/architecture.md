# Architecture

The application is split into a React frontend and a FastAPI backend.

## Frontend

The frontend owns the user interface, board editing, animations, and API calls to the backend.

## Backend

The backend exposes Sudoku-solving endpoints, validates puzzle input, and delegates solving logic to the solver layer.

## Data Flow

1. A user enters or uploads a Sudoku puzzle in the frontend.
2. The frontend sends a 9x9 board to the FastAPI backend.
3. The backend validates the board and solves it.
4. The backend returns the solved board or an error message.
5. The frontend renders the result with animated feedback.

