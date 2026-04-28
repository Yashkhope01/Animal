# === README.md ===

# PET.SCAN// — AI Pet Emotion Recognition

A locally-runnable, demo-ready web application that uses a **MobileNetV2** deep learning model to detect the emotional state of cats and dogs from a single photo. Returns one of four emotions — **Happy**, **Sad**, **Angry**, or **Relaxed** — with confidence scores and personalised care recommendations.

---

## Prerequisites

Before starting, confirm the following tools are installed:

| Tool | Minimum Version | Check Command |
|------|----------------|---------------|
| **Node.js** | 18.x | `node -v` |
| **npm** | 9.x | `npm -v` |
| **Python** | 3.10+ | `python --version` |
| **pip** | 23+ | `pip --version` |

---

## One-Time Setup

### Backend (Python / Flask)

```bash
# 1. Enter the backend directory
cd backend

# 2. Create and activate a virtual environment
python -m venv venv

# Windows PowerShell:
.\venv\Scripts\Activate.ps1

# macOS / Linux:
source venv/bin/activate

# 3. Install dependencies
pip install -r requirements.txt

# 4. Place the trained model file in this directory
#    Download pet_emotion.h5 from:
#    https://github.com/Bratajit-03/Pet-Emotion-Recognition
#    and copy it to:  backend/pet_emotion.h5
```

### Frontend (Next.js)

```bash
# In a separate terminal
cd frontend
npm install
```

---

## Running the App

Open **two terminal windows side by side**.

### Terminal A — Backend (Flask ML API)

```bash
cd backend
.\venv\Scripts\Activate.ps1     # Windows
# source venv/bin/activate       # macOS/Linux
python app.py
```

Expected output:
```
✅  pet_emotion.h5 loaded successfully.
 * Running on http://0.0.0.0:5000
```

### Terminal B — Frontend (Next.js Dev Server)

```bash
cd frontend
npm run dev
```

Open **http://localhost:3000** in your browser.

---

## Mock Mode (No Model File Required)

If `pet_emotion.h5` is unavailable (e.g. demo machine, CI), enable the mock fallback:

1. Open `backend/app.py`
2. **Comment out** the real `/api/analyze` route (lines starting with `@app.route("/api/analyze"` through the end of `def analyze():`)
3. **Uncomment** the two lines under `# --- MOCK FALLBACK ---`:

```python
@app.route("/api/analyze", methods=["POST"])
def analyze_mock():
```

The endpoint will now return a hardcoded `Happy / 95%` response so the full UI flow can be demonstrated without the model.

---

## Project Structure

```
.
├── backend/
│   ├── app.py               # Flask REST API + ML inference
│   ├── requirements.txt     # Pinned Python dependencies
│   └── pet_emotion.h5       # (download separately — not committed)
│
├── frontend/
│   ├── app/
│   │   ├── globals.css      # Design tokens, scanline overlay, scrollbar
│   │   ├── layout.tsx       # Root layout + font imports
│   │   ├── page.tsx         # Main orchestrator — manages AppState
│   │   ├── lib/
│   │   │   └── api.ts       # Typed API client (analyzeImage, checkHealth)
│   │   └── components/
│   │       ├── Header.tsx          # Sticky header + live backend status
│   │       ├── UploadZone.tsx      # Drag-drop / click-to-browse + CTA
│   │       ├── ScanningTerminal.tsx # Animated terminal + progress bar
│   │       ├── ResultsDashboard.tsx # Emotion result + recommendation cards
│   │       ├── RecentScans.tsx     # localStorage scan history strip
│   │       ├── VetSection.tsx      # Emergency vet clinic cards (Pune)
│   │       └── ErrorBoundary.tsx   # Class ErrorBoundary + ApiErrorCard
│   ├── next.config.js
│   ├── tailwind.config.ts
│   ├── tsconfig.json
│   ├── postcss.config.js
│   └── package.json
│
└── README.md
```

---

## Troubleshooting

| Symptom | Cause | Fix |
|---------|-------|-----|
| `CORS error` in browser console | Backend not running or wrong origin | Ensure Flask is on port 5000 and `CORS(app, origins="http://localhost:3000")` is set |
| `OSError: Unable to open file 'pet_emotion.h5'` | Model file missing from `backend/` | Download `pet_emotion.h5` from the GitHub repo and place it in `backend/` |
| `Address already in use — port 5000` | Another process is using port 5000 | Run `lsof -i :5000` (Linux/Mac) or `netstat -ano | findstr :5000` (Win) and kill the PID |
| `Address already in use — port 3000` | Another Next.js dev server is running | Run `npx kill-port 3000` or pass `-- -p 3001` to `npm run dev` |
| `415 Unsupported Media Type` from API | Uploaded file is not JPG/PNG/WEBP | Convert image to a supported format before uploading |
| `File too large` error in UI | Image exceeds 10 MB | Compress or resize the image; the frontend rejects >10 MB client-side |
| Frontend shows `BACKEND OFFLINE` dot | Flask not running or health check fails | Start Flask in Terminal A; allow a few seconds for the 10s poll cycle |
| `Module not found: tensorflow` | venv not activated | Activate the venv (`.\venv\Scripts\Activate.ps1`) before running `python app.py` |

---

## STARTUP COMMANDS

```
## STARTUP COMMANDS

# Terminal A — Backend
cd backend && .\venv\Scripts\Activate.ps1 && python app.py

# Terminal B — Frontend
cd frontend && npm install && npm run dev
```

Visit **http://localhost:3000** — the app is live.
