# ⚖️ ComplianceAI — Back Office Document Risk Reviewer

An AI-powered full-stack application for reviewing compliance documents, identifying regulatory risks, and generating actionable recommendations.

---

## 🏗️ Architecture Overview

```
compliance-reviewer/
├── backend/                    # Node.js + Express API
│   ├── server.js               # Main API server
│   ├── sampleData.js           # 4 synthetic compliance documents
│   ├── package.json
│   └── .env                    # Your API keys (create this)
├── frontend/                   # React application
│   ├── public/index.html
│   ├── src/
│   │   ├── App.js              # Main UI + all components
│   │   └── App.css             # Dark compliance theme
│   └── package.json
├── start.bat                   # Windows quick-start
├── start.sh                    # Mac/Linux quick-start
└── README.md
```

---

## 🚀 Setup & Run (Step by Step)

### Prerequisites
- **Node.js** v18+ — https://nodejs.org
- **Anthropic API Key** — https://console.anthropic.com

### Step 1: Get the Code
Download or clone the `compliance-reviewer` folder to your machine.

### Step 2: Configure API Key

```bash
# In the backend/ folder, create a .env file:
cd backend
cp .env.example .env
```

Open `backend/.env` and add your key:
```
ANTHROPIC_API_KEY=sk-ant-api03-your-actual-key-here
PORT=3001
```

### Step 3: Install Dependencies

```bash
# Install backend
cd backend
npm install

# Install frontend (in a new terminal)
cd frontend
npm install
```

### Step 4: Start the Servers

**Terminal 1 — Backend:**
```bash
cd backend
node server.js
# Should print: ✅ Compliance Reviewer API running on http://localhost:3001
```

**Terminal 2 — Frontend:**
```bash
cd frontend
npm start
# Opens http://localhost:3000 in your browser
```

### OR use the quick-start scripts:
```bash
# Windows
start.bat

# Mac/Linux
chmod +x start.sh && ./start.sh
```

---

## 🗺️ System Flowchart

```
┌─────────────────────────────────────────────────────────────────┐
│                     USER INTERACTION LAYER                       │
│                                                                   │
│   ┌──────────────┐  ┌──────────────┐  ┌──────────────────────┐ │
│   │  Sample Docs │  │ File Upload  │  │    Paste Text        │ │
│   │  (4 prebuilt)│  │  (PDF/TXT)   │  │  (any compliance doc)│ │
│   └──────┬───────┘  └──────┬───────┘  └──────────┬───────────┘ │
└──────────┼──────────────────┼───────────────────── ┼────────────┘
           │                  │                       │
           ▼                  ▼                       ▼
┌─────────────────────────────────────────────────────────────────┐
│                     REACT FRONTEND (Port 3000)                   │
│                                                                   │
│   App.js ──► UploadZone ──► API Call via axios                  │
│                                                                   │
│   Results Display:                                               │
│   ├── ScoreGauge (0-100 risk score)                             │
│   ├── Overview Tab (charts, highlights)                         │
│   ├── Risk Flags Tab (sorted by severity)                       │
│   ├── Compliance Gaps Tab                                        │
│   └── Recommendations Tab                                        │
└─────────────────────────────────┬───────────────────────────────┘
                                  │ HTTP Request
                                  ▼
┌─────────────────────────────────────────────────────────────────┐
│                   EXPRESS BACKEND (Port 3001)                    │
│                                                                   │
│   Routes:                                                        │
│   ├── POST /api/analyze/sample/:id  ← Sample documents          │
│   ├── POST /api/analyze/upload      ← File uploads (multer)     │
│   ├── POST /api/analyze/text        ← Pasted text               │
│   └── GET  /api/health              ← Health check              │
│                                                                   │
│   Processing Pipeline:                                           │
│   1. Receive document text                                       │
│   2. Build compliance prompt + document                         │
│   3. Call Anthropic Claude API                                   │
│   4. Parse JSON response                                         │
│   5. Return structured analysis                                  │
└─────────────────────────────────┬───────────────────────────────┘
                                  │ HTTPS + API Key
                                  ▼
┌─────────────────────────────────────────────────────────────────┐
│                  ANTHROPIC CLAUDE API                            │
│                  Model: claude-sonnet-4-20250514                 │
│                                                                   │
│   System Prompt: Expert compliance reviewer persona             │
│   Knowledge: AML, GDPR, HIPAA, FINRA, SEC, FLSA, etc.         │
│                                                                   │
│   Output JSON Structure:                                         │
│   ├── summary (executive overview)                              │
│   ├── overallRiskScore (0-100)                                  │
│   ├── riskLevel (CRITICAL/HIGH/MEDIUM/LOW)                     │
│   ├── riskFlags[] (flagged clauses with recommendations)        │
│   ├── keyHighlights[] (notable positive/negative clauses)       │
│   ├── complianceGaps[] (missing regulatory requirements)        │
│   ├── recommendations[] (prioritized action items)              │
│   └── metadata                                                   │
└─────────────────────────────────────────────────────────────────┘
```

---

## 📚 Sample Documents Included

| # | Document | Type | Key Risks |
|---|----------|------|-----------|
| 1 | AML & KYC Policy | Financial Compliance | FinCEN gaps, SAR timing, record retention |
| 2 | GDPR Data Privacy Policy | Data Protection | Missing DPO, SAR timing, cookie consent |
| 3 | Employment Contract | HR/Legal | Unenforceable non-compete, whistleblower gag |
| 4 | HIPAA Compliance Manual | Healthcare | Overdue risk analysis, BAA gaps, breach notification |

---

## 🔌 API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/health` | Server health check |
| GET | `/api/sample-documents` | List available sample docs |
| POST | `/api/analyze/sample/:id` | Analyze a sample document |
| POST | `/api/analyze/upload` | Upload and analyze a file |
| POST | `/api/analyze/text` | Analyze pasted text |

---

## ⚙️ VS Code Tips

1. Install the **REST Client** extension to test API endpoints
2. Use **Split Terminal** (Ctrl+Shift+5) to run backend and frontend simultaneously
3. The frontend proxies API calls — `"proxy": "http://localhost:3001"` in package.json
4. Set breakpoints in `server.js` with the Node.js debugger

---

## 🛠️ Troubleshooting

**"ANTHROPIC_API_KEY not set"**
→ Ensure `backend/.env` exists with your key

**"Port 3000 already in use"**
→ Kill the process: `npx kill-port 3000`

**"Module not found"**
→ Run `npm install` in both `backend/` and `frontend/`

**CORS errors in browser**
→ Ensure backend is running on port 3001 before starting frontend

**Analysis returns error**
→ Check that your API key has sufficient credits at console.anthropic.com
