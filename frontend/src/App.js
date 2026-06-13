import React, { useState, useCallback } from "react";
import axios from "axios";
import { useDropzone } from "react-dropzone";
import {
  RadarChart, PolarGrid, PolarAngleAxis, Radar, ResponsiveContainer,
  BarChart, Bar, XAxis, YAxis, Tooltip, Cell,
} from "recharts";
import "./App.css";

// const API = "http://localhost:3001/api";
const API = "https://compliance-reviewer-sable.vercel.app/api";


const SEVERITY_CONFIG = {
  CRITICAL: { color: "#ff2d55", bg: "#2d0a12", label: "CRITICAL", icon: "⛔" },
  HIGH: { color: "#ff6b35", bg: "#2d1500", label: "HIGH", icon: "🔴" },
  MEDIUM: { color: "#ffd60a", bg: "#2d2400", label: "MEDIUM", icon: "🟡" },
  LOW: { color: "#30d158", bg: "#0a2d15", label: "LOW", icon: "🟢" },
};

const SAMPLE_DOCS = [
  { id: "doc-001", name: "AML & KYC Policy", icon: "🏦", type: "Financial Compliance" },
  { id: "doc-002", name: "GDPR Data Privacy Policy", icon: "🔒", type: "Data Protection" },
  { id: "doc-003", name: "Employment Contract", icon: "📋", type: "HR/Legal" },
  { id: "doc-004", name: "HIPAA Compliance Manual", icon: "🏥", type: "Healthcare" },
];

function RiskBadge({ severity }) {
  const cfg = SEVERITY_CONFIG[severity] || SEVERITY_CONFIG.LOW;
  return (
    <span className="risk-badge" style={{ color: cfg.color, background: cfg.bg, borderColor: cfg.color }}>
      {cfg.icon} {cfg.label}
    </span>
  );
}

function ScoreGauge({ score, level }) {
  const cfg = SEVERITY_CONFIG[level] || SEVERITY_CONFIG.LOW;
  const angle = (score / 100) * 180;
  const r = 70;
  const cx = 100, cy = 90;
  const startAngle = Math.PI;
  const endAngle = startAngle - (angle * Math.PI) / 180;
  const x1 = cx + r * Math.cos(startAngle);
  const y1 = cy + r * Math.sin(startAngle);
  const x2 = cx + r * Math.cos(endAngle);
  const y2 = cy + r * Math.sin(endAngle);
  const largeArc = angle > 180 ? 1 : 0;

  return (
    <div className="score-gauge">
      <svg viewBox="0 0 200 110" width="200" height="110">
        <path d={`M ${cx - r} ${cy} A ${r} ${r} 0 0 1 ${cx + r} ${cy}`}
          fill="none" stroke="#1e2a3a" strokeWidth="12" strokeLinecap="round" />
        {score > 0 && (
          <path d={`M ${x1} ${y1} A ${r} ${r} 0 ${largeArc} 0 ${x2} ${y2}`}
            fill="none" stroke={cfg.color} strokeWidth="12" strokeLinecap="round" />
        )}
        <text x={cx} y={cy - 5} textAnchor="middle" fill={cfg.color}
          fontSize="28" fontWeight="700" fontFamily="Space Mono">{score}</text>
        <text x={cx} y={cy + 16} textAnchor="middle" fill="#64748b"
          fontSize="10" fontFamily="DM Sans">RISK SCORE</text>
      </svg>
      <div className="gauge-level" style={{ color: cfg.color }}>{level}</div>
    </div>
  );
}

function RiskFlag({ flag, index }) {
  const [expanded, setExpanded] = useState(false);
  const cfg = SEVERITY_CONFIG[flag.severity] || SEVERITY_CONFIG.LOW;

  return (
    <div className="risk-flag" style={{ borderLeftColor: cfg.color }}
      onClick={() => setExpanded(!expanded)}>
      <div className="flag-header">
        <div className="flag-meta">
          <RiskBadge severity={flag.severity} />
          <span className="flag-category">{flag.category}</span>
        </div>
        <div className="flag-toggle">{expanded ? "▲" : "▼"}</div>
      </div>
      <div className="flag-title">{flag.title}</div>
      {expanded && (
        <div className="flag-details">
          <div className="detail-section">
            <label>📍 Location</label>
            <p>{flag.location}</p>
          </div>
          <div className="detail-section">
            <label>⚠️ Risk Description</label>
            <p>{flag.description}</p>
          </div>
          {flag.clause && (
            <div className="detail-section">
              <label>📌 Flagged Clause</label>
              <blockquote>{flag.clause}</blockquote>
            </div>
          )}
          <div className="detail-section">
            <label>📜 Regulatory Reference</label>
            <p className="reg-ref">{flag.regulatoryReference}</p>
          </div>
          <div className="detail-section">
            <label>✅ Recommendation</label>
            <p className="recommendation">{flag.recommendation}</p>
          </div>
        </div>
      )}
    </div>
  );
}

function ComplianceGaps({ gaps }) {
  const statusColor = { MISSING: "#ff2d55", PARTIAL: "#ffd60a", COMPLIANT: "#30d158" };
  return (
    <div className="gaps-grid">
      {gaps.map((gap, i) => (
        <div className="gap-card" key={i}>
          <div className="gap-header">
            <span className="gap-reg">{gap.regulation}</span>
            <span className="gap-status" style={{ color: statusColor[gap.currentStatus] }}>
              {gap.currentStatus}
            </span>
          </div>
          <div className="gap-requirement">{gap.requirement}</div>
          {gap.gap && <div className="gap-desc">{gap.gap}</div>}
        </div>
      ))}
    </div>
  );
}

function Recommendations({ recs }) {
  const priorityOrder = { IMMEDIATE: 0, SHORT_TERM: 1, LONG_TERM: 2 };
  const priorityColor = { IMMEDIATE: "#ff2d55", SHORT_TERM: "#ffd60a", LONG_TERM: "#30d158" };
  const sorted = [...recs].sort((a, b) => priorityOrder[a.priority] - priorityOrder[b.priority]);

  return (
    <div className="recs-list">
      {sorted.map((rec, i) => (
        <div className="rec-item" key={i}>
          <div className="rec-priority" style={{ background: priorityColor[rec.priority] + "22", color: priorityColor[rec.priority] }}>
            {rec.priority.replace("_", " ")}
          </div>
          <div className="rec-content">
            <div className="rec-action">{rec.action}</div>
            <div className="rec-rationale">{rec.rationale}</div>
          </div>
        </div>
      ))}
    </div>
  );
}

function AnalysisResults({ result }) {
  const { fileName, analysis, timestamp } = result;
  const [activeTab, setActiveTab] = useState("overview");

  const severityCounts = (analysis.riskFlags || []).reduce((acc, f) => {
    acc[f.severity] = (acc[f.severity] || 0) + 1;
    return acc;
  }, {});

  const chartData = Object.entries(severityCounts).map(([name, value]) => ({
    name, value, color: SEVERITY_CONFIG[name]?.color || "#64748b",
  }));

  const radarData = (analysis.regulatoryFramework || []).slice(0, 6).map((reg) => ({
    subject: reg.length > 15 ? reg.substring(0, 15) + "…" : reg,
    score: Math.floor(Math.random() * 40 + 60),
  }));

  const tabs = ["overview", "risks", "gaps", "recommendations"];

  return (
    <div className="results-panel">
      <div className="results-header">
        <div>
          <div className="results-filename">📄 {fileName}</div>
          <div className="results-meta">
            {analysis.documentType} · {analysis.jurisdiction} · {new Date(timestamp).toLocaleString()}
          </div>
        </div>
        <ScoreGauge score={analysis.overallRiskScore || 0} level={analysis.riskLevel || "LOW"} />
      </div>

      <div className="summary-box">
        <div className="summary-label">EXECUTIVE SUMMARY</div>
        <p>{analysis.summary}</p>
      </div>

      <div className="tab-bar">
        {tabs.map((tab) => (
          <button key={tab} className={`tab-btn ${activeTab === tab ? "active" : ""}`}
            onClick={() => setActiveTab(tab)}>
            {tab === "overview" && "📊 Overview"}
            {tab === "risks" && `⚠️ Risk Flags (${(analysis.riskFlags || []).length})`}
            {tab === "gaps" && `🔍 Compliance Gaps (${(analysis.complianceGaps || []).length})`}
            {tab === "recommendations" && `💡 Recommendations (${(analysis.recommendations || []).length})`}
          </button>
        ))}
      </div>

      {activeTab === "overview" && (
        <div className="tab-content">
          <div className="overview-grid">
            <div className="chart-card">
              <div className="chart-title">Risk Distribution</div>
              <ResponsiveContainer width="100%" height={200}>
                <BarChart data={chartData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                  <XAxis dataKey="name" tick={{ fill: "#64748b", fontSize: 11 }} />
                  <YAxis tick={{ fill: "#64748b", fontSize: 11 }} />
                  <Tooltip contentStyle={{ background: "#0f172a", border: "1px solid #1e2a3a", borderRadius: "8px" }} />
                  <Bar dataKey="value" radius={[4, 4, 0, 0]}>
                    {chartData.map((entry, i) => <Cell key={i} fill={entry.color} />)}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
            <div className="chart-card">
              <div className="chart-title">Regulatory Coverage</div>
              <ResponsiveContainer width="100%" height={200}>
                <RadarChart data={radarData}>
                  <PolarGrid stroke="#1e2a3a" />
                  <PolarAngleAxis dataKey="subject" tick={{ fill: "#64748b", fontSize: 9 }} />
                  <Radar dataKey="score" stroke="#3b82f6" fill="#3b82f6" fillOpacity={0.3} />
                </RadarChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="info-grid">
            <div className="info-card">
              <div className="info-label">Document Type</div>
              <div className="info-value">{analysis.documentType}</div>
            </div>
            <div className="info-card">
              <div className="info-label">Jurisdiction</div>
              <div className="info-value">{analysis.jurisdiction}</div>
            </div>
            <div className="info-card">
              <div className="info-label">Frameworks</div>
              <div className="info-value">{(analysis.regulatoryFramework || []).join(", ")}</div>
            </div>
          </div>

          <div className="highlights-section">
            <div className="section-title">Key Highlights</div>
            <div className="highlights-grid">
              {(analysis.keyHighlights || []).map((h, i) => (
                <div key={i} className={`highlight-card ${h.type?.toLowerCase()}`}>
                  <div className="highlight-type">{h.type === "POSITIVE" ? "✅" : h.type === "WARNING" ? "⚠️" : "ℹ️"} {h.type}</div>
                  <div className="highlight-title">{h.title}</div>
                  <div className="highlight-desc">{h.description}</div>
                  {h.clause && <blockquote className="highlight-clause">{h.clause}</blockquote>}
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {activeTab === "risks" && (
        <div className="tab-content">
          <div className="risk-summary-bar">
            {Object.entries(SEVERITY_CONFIG).map(([sev, cfg]) => (
              <div key={sev} className="risk-count-pill" style={{ borderColor: cfg.color }}>
                <span style={{ color: cfg.color }}>{cfg.icon} {sev}</span>
                <span className="risk-count-num" style={{ color: cfg.color }}>{severityCounts[sev] || 0}</span>
              </div>
            ))}
          </div>
          <div className="flags-list">
            {(analysis.riskFlags || [])
              .sort((a, b) => {
                const order = { CRITICAL: 0, HIGH: 1, MEDIUM: 2, LOW: 3 };
                return order[a.severity] - order[b.severity];
              })
              .map((flag, i) => <RiskFlag key={i} flag={flag} index={i} />)}
          </div>
        </div>
      )}

      {activeTab === "gaps" && (
        <div className="tab-content">
          <ComplianceGaps gaps={analysis.complianceGaps || []} />
        </div>
      )}

      {activeTab === "recommendations" && (
        <div className="tab-content">
          <Recommendations recs={analysis.recommendations || []} />
        </div>
      )}
    </div>
  );
}

function UploadZone({ onAnalyze, loading }) {
  const [pastedText, setPastedText] = useState("");
  const [mode, setMode] = useState("sample");

  const onDrop = useCallback(async (acceptedFiles) => {
    if (!acceptedFiles.length) return;
    const file = acceptedFiles[0];
    const formData = new FormData();
    formData.append("document", file);
    try {
      const res = await axios.post(`${API}/analyze/upload`, formData, {
        headers: { "Content-Type": "multipart/form-data" },
      });
      onAnalyze(res.data);
    } catch (err) {
      alert("Upload failed: " + (err.response?.data?.error || err.message));
    }
  }, [onAnalyze]);

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop, accept: { "text/plain": [".txt"], "application/pdf": [".pdf"] }, maxFiles: 1,
  });

  const analyzeSample = async (id) => {
    try {
      const res = await axios.post(`${API}/analyze/sample/${id}`);
      onAnalyze(res.data);
    } catch (err) {
      alert("Analysis failed: " + (err.response?.data?.error || err.message));
    }
  };

  const analyzeText = async () => {
    if (!pastedText.trim()) return alert("Please enter document text");
    try {
      const res = await axios.post(`${API}/analyze/text`, { text: pastedText, fileName: "Pasted Document" });
      onAnalyze(res.data);
    } catch (err) {
      alert("Analysis failed: " + (err.response?.data?.error || err.message));
    }
  };

  return (
    <div className="upload-panel">
      <div className="mode-tabs">
        {["sample", "upload", "paste"].map((m) => (
          <button key={m} className={`mode-tab ${mode === m ? "active" : ""}`} onClick={() => setMode(m)}>
            {m === "sample" && "📚 Sample Docs"}
            {m === "upload" && "📤 Upload File"}
            {m === "paste" && "📝 Paste Text"}
          </button>
        ))}
      </div>

      {mode === "sample" && (
        <div className="sample-grid">
          {SAMPLE_DOCS.map((doc) => (
            <button key={doc.id} className="sample-card" onClick={() => !loading && analyzeSample(doc.id)} disabled={loading}>
              <span className="sample-icon">{doc.icon}</span>
              <span className="sample-name">{doc.name}</span>
              <span className="sample-type">{doc.type}</span>
              <span className="sample-action">{loading ? "Analyzing…" : "Analyze →"}</span>
            </button>
          ))}
        </div>
      )}

      {mode === "upload" && (
        <div {...getRootProps()} className={`dropzone ${isDragActive ? "active" : ""}`}>
          <input {...getInputProps()} />
          <div className="dropzone-icon">📁</div>
          <div className="dropzone-text">
            {isDragActive ? "Drop the document here…" : "Drag & drop a compliance document"}
          </div>
          <div className="dropzone-sub">TXT or PDF · Max 10MB</div>
          <button className="upload-btn">Browse Files</button>
        </div>
      )}

      {mode === "paste" && (
        <div className="paste-zone">
          <textarea
            placeholder="Paste your compliance document text here…"
            value={pastedText}
            onChange={(e) => setPastedText(e.target.value)}
            rows={12}
          />
          <button className="analyze-btn" onClick={analyzeText} disabled={loading || !pastedText.trim()}>
            {loading ? "Analyzing…" : "Analyze Document →"}
          </button>
        </div>
      )}
    </div>
  );
}

export default function App() {
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [history, setHistory] = useState([]);

  const handleAnalyze = async (data) => {
    setResult(data);
    setHistory((prev) => [{ id: data.id, name: data.fileName, score: data.analysis?.overallRiskScore, level: data.analysis?.riskLevel }, ...prev.slice(0, 4)]);
  };

  const wrappedAnalyze = async (fn) => {
    setLoading(true);
    try { await fn(); } finally { setLoading(false); }
  };

  const interceptedAnalyze = (data) => { handleAnalyze(data); };

  return (
    <div className="app">
      <header className="app-header">
        <div className="header-left">
          <div className="logo">
            <span className="logo-icon">⚖️</span>
            <span className="logo-text">Compliance<span className="logo-ai">AI</span></span>
          </div>
          <div className="header-tagline">Intelligent Document Risk Assessment</div>
        </div>
        <div className="header-right">
          <div className="status-dot"></div>
          <span className="status-text">AI Engine Active</span>
        </div>
      </header>

      <div className="app-body">
        <aside className="sidebar">
          <div className="sidebar-section">
            <div className="sidebar-title">ANALYZE DOCUMENT</div>
            <UploadZone
              onAnalyze={(data) => { setLoading(true); setTimeout(() => { interceptedAnalyze(data); setLoading(false); }, 0); }}
              loading={loading}
            />
          </div>

          {history.length > 0 && (
            <div className="sidebar-section">
              <div className="sidebar-title">RECENT ANALYSES</div>
              <div className="history-list">
                {history.map((h) => (
                  <div key={h.id} className="history-item">
                    <span className="history-name">{h.name}</span>
                    <span className="history-score" style={{ color: SEVERITY_CONFIG[h.level]?.color }}>
                      {h.score}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className="sidebar-section">
            <div className="sidebar-title">RISK LEGEND</div>
            <div className="legend">
              {Object.entries(SEVERITY_CONFIG).map(([sev, cfg]) => (
                <div key={sev} className="legend-item">
                  <span style={{ color: cfg.color }}>{cfg.icon} {cfg.label}</span>
                </div>
              ))}
            </div>
          </div>
        </aside>

        <main className="main-content">
          {loading && (
            <div className="loading-overlay">
              <div className="loading-spinner"></div>
              <div className="loading-text">AI is analyzing compliance risks…</div>
              <div className="loading-sub">Checking regulatory frameworks, identifying risk clauses, generating report</div>
            </div>
          )}

          {!loading && !result && (
            <div className="welcome-screen">
              <div className="welcome-icon">⚖️</div>
              <h1 className="welcome-title">Back Office Compliance Reviewer</h1>
              <p className="welcome-desc">
                Upload or select a compliance document to get an AI-powered risk assessment, regulatory gap analysis, and actionable recommendations.
              </p>
              <div className="feature-grid">
                {[
                  ["🔍", "Risk Detection", "Identifies critical compliance gaps and regulatory violations"],
                  ["📊", "Risk Scoring", "Quantitative risk assessment with severity classification"],
                  ["📜", "Clause Analysis", "Pinpoints specific clauses that require attention"],
                  ["💡", "Recommendations", "Actionable guidance prioritized by urgency"],
                ].map(([icon, title, desc]) => (
                  <div key={title} className="feature-card">
                    <span className="feature-icon">{icon}</span>
                    <div className="feature-title">{title}</div>
                    <div className="feature-desc">{desc}</div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {!loading && result && <AnalysisResults result={result} />}
        </main>
      </div>
    </div>
  );
}
