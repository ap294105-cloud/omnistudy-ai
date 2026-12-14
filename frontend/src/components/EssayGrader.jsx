import React, { useState, useEffect, useRef } from 'react';
import { Award, Edit3, AlertCircle, Send, CheckCircle } from 'lucide-react';

function formatScore(val) {
  const num = Number(val);
  if (!Number.isFinite(num)) return '--';
  return `${Math.max(0, Math.min(100, Math.round(num)))}%`;
}

export default function EssayGrader({ courseId, notes, apiBase, isDemoMode }) {
  const [question, setQuestion] = useState("Explain the central theme and main concepts of your uploaded study material, describing how they connect.");
  const [answer, setAnswer] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [report, setReport] = useState(null);
  const reqIdRef = useRef(0);
  const demoTimerRef = useRef(null);

  useEffect(() => {
    reqIdRef.current += 1;
    if (demoTimerRef.current) {
      clearTimeout(demoTimerRef.current);
      demoTimerRef.current = null;
    }
    setReport(null);
    setError("");
    setLoading(false);
  }, [courseId]);

  useEffect(() => {
    return () => {
      if (demoTimerRef.current) {
        clearTimeout(demoTimerRef.current);
      }
    };
  }, []);

  const MOCK_ESSAY_GRADE = {
    grade: 85,
    accuracyScore: 90,
    detailScore: 80,
    clarityScore: 85,
    feedback: "Your essay response is structurally clear and correctly identifies the main stages of photosynthesis. You accurately explained that light-dependent reactions occur in the thylakoid membranes and split water to release oxygen. To achieve a higher score, you should elaborate more on the specific role of Rubisco in carbon fixation and explain the conversion steps of ATP and NADPH within the stroma.",
    modelAnswer: "Photosynthesis is split into two primary phases: Light Reactions and the Calvin Cycle. Light reactions occur in the thylakoids, where chlorophyll absorbs photons, splitting $H_2O$ (photolysis) to release oxygen and generate ATP and NADPH. These energy carriers move to the stroma, where the Calvin Cycle uses the enzyme Rubisco to fix CO2 into glyceraldehyde-3-phosphate (G3P), which eventually synthesizes glucose ($C_6H_{12}O_6$).",
    recommendations: [
      "Mention the enzyme Rubisco when discussing carbon fixation.",
      "Elaborate on how ATP and NADPH are oxidized back into ADP and NADP+.",
      "Highlight the physical structure differences between stroma and thylakoids."
    ]
  };

  const presets = [
    "Explain the central theme and main concepts of your uploaded study material, describing how they connect.",
    "Elaborate on the most complex key concept in your study notes. What is its definition, how does it work, and what is a practical analogy for it?",
    "Provide a detailed summary of the main arguments, bullet points, or pathways presented in your material, discussing their practical implications."
  ];

  const handleGrade = async () => {
    if (!question.trim()) {
      setError("Please provide an essay question prompt.");
      return;
    }

    if (!answer.trim()) {
      setError("Please write your essay answer before submitting.");
      return;
    }

    if (!isDemoMode && (!notes || !notes.trim())) {
      setError("Please add study notes in the sidebar before grading your essay.");
      return;
    }

    const reqId = ++reqIdRef.current;
    setLoading(true);
    setError("");
    setReport(null);

    if (isDemoMode) {
      demoTimerRef.current = setTimeout(() => {
        demoTimerRef.current = null;
        if (reqIdRef.current !== reqId) return;
        setReport(MOCK_ESSAY_GRADE);
        setLoading(false);
      }, 700);
      return;
    }

    try {
      const res = await fetch(`${apiBase}/api/grade-essay`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          notes,
          essayQuestion: question,
          essayAnswer: answer
        })
      });

      if (!res.ok) {
        let message = "Failed to grade your essay response.";
        try {
          const errData = await res.json();
          if (errData?.error) message = errData.error;
        } catch {
          message = `Failed to grade your essay response (HTTP ${res.status}).`;
        }
        throw new Error(message);
      }

      const data = await res.json();
      if (!data || typeof data !== 'object' || Array.isArray(data)) {
        throw new Error("Unexpected response format while grading essay.");
      }
      if (reqIdRef.current === reqId) {
        setReport(data);
      }
    } catch (err) {
      console.error(err);
      if (reqIdRef.current === reqId) {
        setError(err.message || "An error occurred during grading.");
      }
    } finally {
      if (reqIdRef.current === reqId) {
        setLoading(false);
      }
    }
  };

  return (
    <div className="view-container">
      <div className="study-guide-layout" style={{ display: 'grid', gridTemplateColumns: '1fr', gap: '20px' }}>
        
        {/* Essay Grader Input Box */}
        <div className="glass-panel" style={{ padding: '2rem' }}>
          <h3 className="guide-section-title">
            <Edit3 className="logo-icon" size={18} style={{ background: 'rgba(99, 102, 241, 0.1)', color: 'var(--primary)', border: '1px solid rgba(99, 102, 241, 0.2)' }} />
            Self-Assessment Essay Grader
          </h3>
          
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            <div>
              <span style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>Choose or write an essay prompt:</span>
              
              <div style={{ display: 'flex', gap: '8px', overflowX: 'auto', padding: '6px 0' }}>
                {presets.map((preset, idx) => (
                  <button
                    key={idx}
                    className="btn btn-secondary"
                    style={{ fontSize: '0.75rem', padding: '6px 12px', whiteSpace: 'nowrap', minHeight: 'auto', background: question === preset ? 'rgba(99, 102, 241, 0.05)' : 'rgba(255,255,255,0.01)', borderColor: question === preset ? 'var(--primary)' : 'var(--border-color)' }}
                    onClick={() => setQuestion(preset)}
                  >
                    Preset {idx + 1}
                  </button>
                ))}
              </div>

              <input
                type="text"
                className="input-text"
                value={question}
                onChange={(e) => setQuestion(e.target.value)}
                placeholder="Type your study question here..."
                style={{ width: '100%', marginTop: '6px' }}
                disabled={loading}
              />
            </div>

            <div>
              <span style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>Type your response essay:</span>
              <textarea
                className="input-text input-textarea"
                value={answer}
                onChange={(e) => setAnswer(e.target.value)}
                placeholder="Write your long-form response here (at least 1-2 paragraphs recommended)..."
                style={{ width: '100%', minHeight: '160px', marginTop: '6px' }}
                disabled={loading}
              />
            </div>

            {error && (
              <div style={{ display: 'flex', gap: '8px', color: 'var(--danger)', fontSize: '0.85rem', background: 'rgba(239, 68, 68, 0.05)', padding: '10px 14px', borderRadius: '8px', border: '1px solid rgba(239, 68, 68, 0.1)' }}>
                <AlertCircle size={16} />
                <span>{error}</span>
              </div>
            )}

            <button
              className={`btn btn-primary ${loading ? 'btn-disabled' : ''}`}
              onClick={handleGrade}
              disabled={loading}
              style={{ alignSelf: 'flex-start', display: 'flex', alignItems: 'center', gap: '8px' }}
            >
              <Send size={16} />
              {loading ? "AI Examiner Grading..." : "Submit for AI Grading"}
            </button>
          </div>
        </div>

        {/* AI Scorecard Result */}
        {report && (
          <div className="glass-panel" style={{ padding: '2rem', display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
            
            {/* Scorecard Header */}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid var(--border-color)', paddingBottom: '1rem' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                <Award className="logo-icon" size={24} style={{ color: 'var(--warning)', background: 'rgba(245, 158, 11, 0.1)' }} />
                <div>
                  <h4 style={{ fontSize: '1.2rem', fontWeight: 800 }}>AI Evaluation Report</h4>
                  <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>Graded against course materials</span>
                </div>
              </div>
              
              <div style={{ textAlign: 'center', background: 'rgba(99, 102, 241, 0.1)', border: '1px solid rgba(99, 102, 241, 0.2)', borderRadius: '12px', padding: '8px 16px' }}>
                <span style={{ fontSize: '0.75rem', color: 'var(--primary)', fontWeight: 600, textTransform: 'uppercase' }}>Overall Score</span>
                <h3 style={{ fontSize: '1.75rem', fontWeight: 900, color: 'var(--text-primary)', margin: 0 }}>{formatScore(report.grade)}</h3>
              </div>
            </div>

            {/* Rubrics Grid */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: '15px' }}>
              <div className="glass-panel" style={{ padding: '1rem', textAlign: 'center', background: 'rgba(255,255,255,0.01)' }}>
                <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>Accuracy</span>
                <h4 style={{ fontSize: '1.4rem', fontWeight: 800, marginTop: '4px', color: 'var(--secondary)' }}>{formatScore(report.accuracyScore)}</h4>
              </div>
              <div className="glass-panel" style={{ padding: '1rem', textAlign: 'center', background: 'rgba(255,255,255,0.01)' }}>
                <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>Completeness</span>
                <h4 style={{ fontSize: '1.4rem', fontWeight: 800, marginTop: '4px', color: 'var(--accent)' }}>{formatScore(report.detailScore)}</h4>
              </div>
              <div className="glass-panel" style={{ padding: '1rem', textAlign: 'center', background: 'rgba(255,255,255,0.01)' }}>
                <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>Clarity</span>
                <h4 style={{ fontSize: '1.4rem', fontWeight: 800, marginTop: '4px', color: 'var(--warning)' }}>{formatScore(report.clarityScore)}</h4>
              </div>
            </div>

            {/* Critique Feedback */}
            {typeof report.feedback === 'string' && report.feedback.trim() && (
              <div>
                <span style={{ fontSize: '0.85rem', color: 'var(--text-muted)', fontWeight: 600, textTransform: 'uppercase' }}>Critique & Analysis</span>
                <div className="guide-summary" style={{ marginTop: '8px', color: 'var(--text-secondary)', fontSize: '0.95rem', lineHeight: '1.6' }}>
                  {report.feedback.replace(/\r\n/g, '\n').split('\n\n').map((para, idx) => (
                    <p key={idx}>{para}</p>
                  ))}
                </div>
              </div>
            )}

            {/* Recommendations */}
            {Array.isArray(report.recommendations) && report.recommendations.length > 0 && (
              <div>
                <span style={{ fontSize: '0.85rem', color: 'var(--text-muted)', fontWeight: 600, textTransform: 'uppercase' }}>Improvement Action Checklist</span>
                <ul className="bullets-list" style={{ marginTop: '8px' }}>
                  {report.recommendations.map((rec, idx) => (
                    <li key={idx} style={{ display: 'flex', gap: '8px', alignItems: 'flex-start', color: 'var(--text-secondary)', fontSize: '0.9rem', marginBottom: '6px' }}>
                      <CheckCircle size={14} style={{ color: 'var(--primary)', flexShrink: 0, marginTop: '3px' }} />
                      <span>{rec}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {/* Reference Model Answer */}
            {report.modelAnswer && (
              <div style={{ background: 'rgba(16, 185, 129, 0.02)', border: '1px solid rgba(16, 185, 129, 0.1)', borderRadius: '12px', padding: '1.5rem' }}>
                <span style={{ fontSize: '0.85rem', color: 'var(--secondary)', fontWeight: 700, textTransform: 'uppercase' }}>Reference Model Answer (100% standard)</span>
                <p style={{ marginTop: '8px', fontSize: '0.95rem', color: 'var(--text-secondary)', lineHeight: '1.6' }}>
                  {report.modelAnswer}
                </p>
              </div>
            )}

          </div>
        )}

      </div>
    </div>
  );
}
