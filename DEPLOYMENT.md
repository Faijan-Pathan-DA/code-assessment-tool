# FaizanLens Production Deployment Guide

FaizanLens uses a split architecture:
- **Frontend**: React + TypeScript + Vite SPA hosted on **Vercel**
- **Backend**: FastAPI + Google Gemini API service hosted on **Render**

---

## 1. Backend Deployment on Render (Web Service)

1. Push your repository to GitHub/GitLab (verify `.env` is **not** committed).
2. In the **Render Dashboard**, click **New + -> Web Service** and connect the repository.
3. Configure the service settings:
   - **Runtime**: Python 3
   - **Root Directory**: `backend`
   - **Build Command**: `pip install -r requirements.txt` *(production dependencies only; development/test dependencies live in `requirements-dev.txt`)*
   - **Start Command**:
     ```bash
     uvicorn app.main:app --host 0.0.0.0 --port $PORT
     ```
   - **Health Check Path**: `/health`
4. Add the **Environment Variables** in Render (**Environment** tab):

| Variable | Required | Example / Default | Purpose |
|---|---|---|---|
| `GEMINI_API_KEY` | Yes | `your_gemini_api_key` | Server-side Google Gemini API key (never expose on frontend). |
| `CORS_ORIGINS` | Yes (prod) | `https://your-app.vercel.app` | Comma-separated browser origins allowed by CORS (no trailing slashes). |
| `BACKEND_ENV` | Recommended | `production` | Environment label (`development` by default). |
| `APP_NAME` | Optional | `CodeLens` | API title and health check telemetry name. |
| `GEMINI_MODEL` | Optional | `gemini-3.5-flash-lite` | Primary Gemini model ID (verified working model). |
| `GEMINI_THINKING_LEVEL` | Optional | `LOW` | `MINIMAL`, `LOW`, `MEDIUM`, or `HIGH` (`LOW` recommended). |
| `GEMINI_MAX_OUTPUT_TOKENS` | Optional | `4096` | Max output tokens per analysis (`512`–`8192`). |
| `GEMINI_TIMEOUT_S` | Optional | `20` | Gemini request timeout in seconds (`5`–`60`). |
| `GEMINI_FALLBACK_MODEL` | Optional | *(empty)* | Optional fallback model if primary times out/rate-limits. |

> **Note:** Render injects `PORT` automatically. Do **not** manually override `PORT` unless required by custom infrastructure.

5. Deploy the service and copy its live URL (for example, `https://codelens-api.onrender.com`).

---

## 2. Frontend Deployment on Vercel

1. In the **Vercel Dashboard**, click **Add New... -> Project** and import the same repository.
2. Configure the project settings:
   - **Root Directory**: `frontend`
   - **Framework Preset**: Vite
   - **Build Command**: `npm run build`
   - **Output Directory**: `dist`
3. Add the **Environment Variable** in Vercel (**Settings -> Environment Variables**):

| Variable | Required | Example | Purpose |
|---|---|---|---|
| `VITE_API_URL` | Yes | `https://codelens-api.onrender.com` | Public URL of your deployed Render FastAPI backend (no trailing slash). |

4. Deploy the project and copy your production Vercel URL (for example, `https://codelens.vercel.app`).

---

## 3. Connect Frontend & Backend (CORS Setup)

1. Return to your **Render** Web Service -> **Environment**.
2. Set `CORS_ORIGINS` to your exact Vercel URL (without a trailing slash):
   ```text
   CORS_ORIGINS=https://codelens.vercel.app
   ```
3. If you also want to test a local frontend or Vercel custom domain against the backend, separate origins with commas (no spaces needed, trailing slashes are normalized automatically):
   ```text
   CORS_ORIGINS=https://codelens.vercel.app,https://codelens.yourdomain.com,http://localhost:5173
   ```
4. Save and trigger a Render redeploy/restart so the updated `CORS_ORIGINS` takes effect.

---

## 4. Verify the Production Deployment

1. **Backend health endpoints**:
   - Visit `https://your-render-service.onrender.com/health`
   - Visit `https://your-render-service.onrender.com/api/health`
   - Both should return HTTP `200` JSON with `"status": "healthy"`.
2. **Frontend <-> Backend telemetry**:
   - Open your Vercel URL in a browser.
   - Confirm the top bar status badge displays `ONLINE` (if Render free tier was sleeping, it briefly displays `WAKING` and transitions to `ONLINE` once booted).
3. **End-to-end analysis check**:
   - Click a sample snippet (e.g. **DOM XSS & Input**) and click **Analyze Code**.
   - Confirm structured findings, Overall Score, and Beginner `WHAT / WHY / HOW` cards render without browser console CORS errors.
4. **Error handling check**:
   - Empty submissions are caught cleanly in the UI.
   - Network timeouts or sleeping backend instances display clear retryable errors instead of crashing.

---

## 5. Security Checklist

- `GEMINI_API_KEY` lives **only** in Render environment variables and local untracked `backend/.env`.
- Frontend bundle contains **no** API secrets and **no** hardcoded `localhost` API URL fallback in production builds.
- `.gitignore` ignores `.env` and `.env.*` while preserving `.env.example` templates.
- Submitted user source code is treated purely as untrusted text sent to Gemini for static inspection and is **never executed**.
