# Setup

## Backend

From the project root:

```powershell
python -m venv backend/.venv
backend/.venv/Scripts/Activate.ps1
pip install -r backend/requirements.txt
uvicorn backend.main:app --reload
```

The API runs at:

```text
http://localhost:8000
```

Health checks are available at both:

```text
http://localhost:8000/health
http://localhost:8000/api/health
```

## Frontend

From the project root:

```powershell
cd frontend
npm install
npm run dev
```

The frontend runs at:

```text
http://localhost:5173
```

## Tests

Backend tests:

```powershell
pytest backend
```
