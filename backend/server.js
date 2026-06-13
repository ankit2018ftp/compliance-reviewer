import dotenv from "dotenv";
import path from "path";
import { fileURLToPath } from "url";

// This guarantees Node looks exactly where server.js lives, every single time
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
dotenv.config({ path: path.resolve(__dirname, ".env") });

import express from "express";
import cors from "cors";
import multer from "multer";
import { v4 as uuidv4 } from "uuid";
import { GoogleGenAI } from "@google/genai";
import { sampleDocuments } from "./sampleData.js";

// ── API Key Diagnostic Layer ───────────────────────────────────────
const RAW_KEY = (process.env.GEMINI_API_KEY || "").trim();

console.log("\n═══════════════════════════════════════════");
console.log("   ComplianceAI Backend — Key Diagnostics");
console.log("═══════════════════════════════════════════");

if (!RAW_KEY) {
  console.error("✗ GEMINI_API_KEY is MISSING from backend/.env");
  console.error("  Please ensure your .env has: GEMINI_API_KEY=AIzaSy...");
  process.exit(1);
}

if (RAW_KEY.includes("YOUR_ACTUAL") || RAW_KEY.includes("placeholder")) {
  console.error("✗ API key is still the placeholder — paste your real key from AI Studio.");
  process.exit(1);
}

console.log(`✓ Google Gemini Key loaded: ${RAW_KEY.slice(0, 10)}…${RAW_KEY.slice(-4)} (${RAW_KEY.length} chars)`);
console.log("═══════════════════════════════════════════\n");
// ───────────────────────────────────────────────────────────────────

const app = express();
const PORT = process.env.PORT || 3001;

app.use(cors());
app.use(express.json({ limit: "10mb" }));

const storage = multer.memoryStorage();
const upload = multer({
  storage,
  limits: { fileSize: 10 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    const allowed = [
      "application/pdf", "text/plain", "text/html", "application/msword",
      "application/vnd.openxmlformats-officedocument.wordprocessingml.document"
    ];
    if (allowed.includes(file.mimetype) || file.originalname.endsWith(".txt") || file.originalname.endsWith(".pdf")) {
      cb(null, true);
    } else {
      cb(new Error("Only PDF, TXT, and DOC files are allowed"));
    }
  },
});

// Initialize the Official Google GenAI Client
const ai = new GoogleGenAI({ apiKey: RAW_KEY });

const COMPLIANCE_SYSTEM_PROMPT = `You are an expert compliance document reviewer with deep knowledge of:
- Financial regulations (SEC, FINRA, Basel III, Dodd-Frank, MiFID II)
- Data privacy laws (GDPR, CCPA, HIPAA, PDPA)
- Anti-money laundering (AML) and KYC requirements
- Employment law and workplace compliance
- Environmental regulations (ESG, EPA)
- Healthcare regulations (FDA, CMS)

Your task is to analyze compliance documents and provide:
1. A structured risk assessment with severity levels (CRITICAL, HIGH, MEDIUM, LOW)
2. Key clause identification and annotation
3. Regulatory gap analysis
4. Actionable recommendations

Always respond in valid JSON format with this exact structure:
{
  "summary": "Brief executive summary of the document",
  "overallRiskScore": 45,
  "riskLevel": "CRITICAL|HIGH|MEDIUM|LOW",
  "documentType": "Type of compliance document",
  "jurisdiction": "Applicable jurisdiction",
  "regulatoryFramework": ["List of applicable regulations"],
  "riskFlags": [
    {
      "id": "unique-id",
      "severity": "CRITICAL|HIGH|MEDIUM|LOW",
      "category": "Category name",
      "title": "Short flag title",
      "description": "Detailed description of the risk",
      "clause": "The specific text or clause that triggered this flag",
      "location": "Section/paragraph reference",
      "recommendation": "Specific actionable recommendation",
      "regulatoryReference": "Specific regulation or standard violated"
    }
  ],
  "keyHighlights": [
    {
      "id": "unique-id",
      "type": "POSITIVE|WARNING|NEUTRAL",
      "title": "Highlight title",
      "description": "Description",
      "clause": "Relevant clause text"
    }
  ],
  "complianceGaps": [
    {
      "regulation": "Regulation name",
      "requirement": "What is required",
      "currentStatus": "MISSING|PARTIAL|COMPLIANT",
      "gap": "Description of what is missing"
    }
  ],
  "recommendations": [
    {
      "priority": "IMMEDIATE|SHORT_TERM|LONG_TERM",
      "action": "Recommended action",
      "rationale": "Why this is needed"
    }
  ],
  "metadata": {
    "analysisDate": "ISO date string",
    "documentLength": 5000,
    "clausesAnalyzed": 12
  }
}`;

async function analyzeDocument(documentText, fileName) {
  // Call Gemini using the latest, official generateContent token schemas
  const response = await ai.models.generateContent({
    model: "gemini-2.5-flash", 
    contents: `Please analyze this compliance document for risks, regulatory adherence, and key clauses.

Document Name: ${fileName}
Document Content:
---
${documentText.substring(0, 15000)}
---

Provide a thorough compliance review following the JSON format specified. Be specific about which regulations apply and identify all risk factors.`,
    config: {
      systemInstruction: COMPLIANCE_SYSTEM_PROMPT,
      // Forces Gemini to strictly conform to raw JSON structures out-of-the-box
      responseMimeType: "application/json" 
    }
  });

  if (!response.text) throw new Error("Empty response received from Gemini engine.");
  
  const cleaned = response.text.replace(/```json\n?|\n?```/g, "").trim();
  return JSON.parse(cleaned);
}

// Routes
app.get("/api/health", (req, res) => {
  res.json({ status: "ok", message: "Compliance Reviewer API is running on Gemini engine" });
});

app.get("/api/sample-documents", (req, res) => {
  res.json(sampleDocuments.map((d) => ({ id: d.id, name: d.name, type: d.type, size: d.content.length })));
});

app.post("/api/analyze/sample/:id", async (req, res) => {
  try {
    const doc = sampleDocuments.find((d) => d.id === req.params.id);
    if (!doc) return res.status(404).json({ error: "Sample document not found" });

    const analysis = await analyzeDocument(doc.content, doc.name);
    res.json({
      id: uuidv4(),
      fileName: doc.name,
      fileSize: doc.content.length,
      analysis,
      timestamp: new Date().toISOString(),
    });
  } catch (err) {
    console.error("Analysis error:", err);
    res.status(500).json({ error: err.message || "Analysis failed" });
  }
});

app.post("/api/analyze/upload", upload.single("document"), async (req, res) => {
  try {
    if (!req.file) return res.status(400).json({ error: "No file uploaded" });

    let text = req.file.buffer.toString("utf-8");
    if (!text || text.length < 10) {
      text = req.file.buffer.toString("latin1");
    }

    const analysis = await analyzeDocument(text, req.file.originalname);
    res.json({
      id: uuidv4(),
      fileName: req.file.originalname,
      fileSize: req.file.size,
      analysis,
      timestamp: new Date().toISOString(),
    });
  } catch (err) {
    console.error("Upload analysis error:", err);
    res.status(500).json({ error: err.message || "Analysis failed" });
  }
});

app.post("/api/analyze/text", async (req, res) => {
  try {
    const { text, fileName } = req.body;
    if (!text) return res.status(400).json({ error: "No text provided" });

    const analysis = await analyzeDocument(text, fileName || "Pasted Document");
    res.json({
      id: uuidv4(),
      fileName: fileName || "Pasted Document",
      fileSize: text.length,
      analysis,
      timestamp: new Date().toISOString(),
    });
  } catch (err) {
    console.error("Text analysis error:", err);
    res.status(500).json({ error: err.message || "Analysis failed" });
  }
});

app.listen(PORT, () => {
  console.log(`✅ Compliance Reviewer API running seamlessly on http://localhost:${PORT}`);
});