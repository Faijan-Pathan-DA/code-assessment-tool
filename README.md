# FaizanLens — AI-Powered Code Assessment & Improvement Tool

FaizanLens is a developer-focused code analysis web application where users paste or upload source code to receive syntax/logic bug detection, security weakness explanations, highlighted problematic lines, suggested fixes, and an overall code quality score.

## Technology Stack

### Frontend
- React
- TypeScript
- Vite
- Tailwind CSS
- Axios

### Backend
- Python
- FastAPI
- Uvicorn
- Pydantic
- python-dotenv

## Project Structure

```text
FaizanLens/
├── frontend/
├── backend/
│   ├── app/
│   │   ├── __init__.py
│   │   ├── main.py
│   │   ├── routes/
│   │   │   └── __init__.py
│   │   ├── services/
│   │   │   └── __init__.py
│   │   ├── schemas/
│   │   │   └── __init__.py
│   │   └── core/
│   │       └── __init__.py
│   ├── requirements.txt
│   └── .env.example
├── .gitignore
└── README.md
```

## Setup Instructions

### Frontend Setup

```powershell
cd frontend
npm install
```

### Backend Setup

```powershell
cd backend
python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
# Or install with test dependencies:
pip install -r requirements-dev.txt
Copy-Item .env.example .env
```

*(If PowerShell blocks script activation, run commands directly with `.\.venv\Scripts\python.exe -m pip install -r requirements.txt` and `.\.venv\Scripts\python.exe -m uvicorn ...`.)*

## Running Development Servers

Frontend and backend run independently in separate terminals:

**Backend (port 8000):**
```powershell
cd backend
.\.venv\Scripts\python.exe -m uvicorn app.main:app --reload --port 8000
```
Health check: `GET http://127.0.0.1:8000/api/health`

**Frontend (port 5173):**
```powershell
cd frontend
npm run dev
```
App URL: `http://localhost:5173`
