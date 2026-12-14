import React, { useState, useEffect, useRef } from 'react';
import { BookOpen, Key, CheckSquare, Lightbulb, FileText, Volume2, VolumeX, Printer, Brain, Loader2, AlertCircle } from 'lucide-react';
import Latex from './Latex';

export default function StudyGuide({ data, notes, apiBase, isDemoMode }) {
  const [activeSpeech, setActiveSpeech] = useState(null);
  const [mnemonics, setMnemonics] = useState([]);
  const [loadingMnemonics, setLoadingMnemonics] = useState(false);
  const [mnemonicError, setMnemonicError] = useState('');
  const mnemonicReqIdRef = useRef(0);
  const demoTimerRef = useRef(null);

  const MOCK_MNEMONICS = [
    {
      term: "Photosynthesis Stages",
      acronym: "L.B. C.S.",
      phrase: "Light Batteries, Calvin Sugar",
      description: "Helps you recall that Light reactions charge the ATP/NADPH batteries, while the Calvin Cycle constructs the Glucose sugar."
    },
    {
      term: "Inputs of Photosynthesis",
      acronym: "W.C.S.",
      phrase: "Water, Carbon, Sunlight",
      description: "The three raw ingredients plants need to initiate sugar building."
    }
  ];

  // Reset generated mnemonics and invalidate in-flight requests when study guide data changes
  useEffect(() => {
    mnemonicReqIdRef.current += 1;
    if (demoTimerRef.current) {
      clearTimeout(demoTimerRef.current);
      demoTimerRef.current = null;
    }
    setMnemonics([]);
    setMnemonicError('');
    setLoadingMnemonics(false);
  }, [data]);

  // Cancel speech and pending demo timer on unmount
  useEffect(() => {
    return () => {
      if (demoTimerRef.current) {
        clearTimeout(demoTimerRef.current);
      }
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);

  if (!data) {
    return (
      <div className="empty-state">
        <div className="empty-state-icon"><BookOpen size={40} /></div>
        <h3 className="empty-state-title">No Study Guide Generated</h3>
        <p className="empty-state-desc">Input study notes and generate a study guide to begin.</p>
      </div>
    );
  }

  const summary = typeof data.summary === 'string' ? data.summary : '';
  const keyConcepts = Array.isArray(data.keyConcepts)
    ? data.keyConcepts.filter(item => item && typeof item.concept === 'string' && item.concept.trim())
    : [];
  const bulletPoints = Array.isArray(data.bulletPoints)
    ? data.bulletPoints.filter(item => typeof item === 'string' && item.trim())
    : [];
  const studyTips = Array.isArray(data.studyTips)
    ? data.studyTips.filter(item => typeof item === 'string' && item.trim())
    : [];

  const toggleSpeak = (text, id) => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;

    if (activeSpeech === id) {
      window.speechSynthesis.cancel();
      setActiveSpeech(null);
    } else {
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.onend = () => setActiveSpeech(null);
      utterance.onerror = () => setActiveSpeech(null);
      setActiveSpeech(id);
      window.speechSynthesis.speak(utterance);
    }
  };

  const handleGenerateMnemonics = async () => {
    if (loadingMnemonics || !keyConcepts.length) return;
    const reqId = ++mnemonicReqIdRef.current;
    setLoadingMnemonics(true);
    setMnemonicError('');

    if (isDemoMode) {
      demoTimerRef.current = setTimeout(() => {
        demoTimerRef.current = null;
        if (mnemonicReqIdRef.current !== reqId) return;
        setMnemonics(MOCK_MNEMONICS);
        setLoadingMnemonics(false);
      }, 600);
      return;
    }

    try {
      const termsList = keyConcepts.map(c => c.concept).filter(Boolean);
      const res = await fetch(`${apiBase}/api/generate-mnemonics`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ notes, terms: termsList })
      });
      if (!res.ok) {
        let message = "Failed to generate mnemonics.";
        try {
          const errData = await res.json();
          if (errData?.error) message = errData.error;
        } catch {
          message = `Failed to generate mnemonics (HTTP ${res.status}).`;
        }
        throw new Error(message);
      }
      const result = await res.json();
      if (!Array.isArray(result)) {
        throw new Error("Unexpected response format while generating mnemonics.");
      }
      if (mnemonicReqIdRef.current === reqId) {
        setMnemonics(result.filter(m => m && (m.term || m.phrase)));
      }
    } catch (e) {
      console.error(e);
      if (mnemonicReqIdRef.current === reqId) {
        setMnemonicError(e.message || "Failed to generate mnemonics.");
      }
    } finally {
      if (mnemonicReqIdRef.current === reqId) {
        setLoadingMnemonics(false);
      }
    }
  };

  return (
    <div className="view-container">
      <div className="study-guide-layout">
        
        {/* Title / Summary Section */}
        {summary && (
          <div className="glass-panel" style={{ padding: '2rem' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
              <h3 className="guide-section-title" style={{ marginBottom: 0 }}>
                <FileText className="logo-icon" size={18} style={{ background: 'rgba(99, 102, 241, 0.1)', color: 'var(--primary)', border: '1px solid rgba(99, 102, 241, 0.2)' }} />
                Executive Summary
              </h3>
              <div style={{ display: 'flex', gap: '8px' }}>
                <button 
                  className="mindmap-control-btn" 
                  onClick={() => window.print()}
                  title="Print Study Guide"
                  style={{ width: '28px', height: '28px', padding: 0 }}
                >
                  <Printer size={14} />
                </button>
                <button 
                  className="mindmap-control-btn" 
                  onClick={() => toggleSpeak(summary, 'summary')}
                  title={activeSpeech === 'summary' ? "Stop Reading" : "Read Summary"}
                  style={{ width: '28px', height: '28px', padding: 0 }}
                >
                  {activeSpeech === 'summary' ? <VolumeX size={14} style={{ color: 'var(--danger)' }} /> : <Volume2 size={14} />}
                </button>
              </div>
            </div>
            <div className="guide-summary">
              {summary.split('\n\n').map((paragraph, idx) => (
                <p key={idx}><Latex>{paragraph}</Latex></p>
              ))}
            </div>
          </div>
        )}

        {/* Key Concepts List */}
        {keyConcepts.length > 0 && (
          <div>
            <h3 className="guide-section-title">
              <Key className="logo-icon" size={18} style={{ background: 'rgba(168, 85, 247, 0.1)', color: 'var(--accent)', border: '1px solid rgba(168, 85, 247, 0.2)' }} />
              Key Terms & Concepts
            </h3>
            <div className="concepts-grid">
              {keyConcepts.map((item, idx) => {
                const conceptSpeechText = `${item.concept}. Definition: ${item.definition || ''}. Explanation: ${item.explanation || ''}`;
                const speechId = `concept-${idx}`;
                return (
                  <div key={idx} className="concept-card glass-panel" style={{ position: 'relative' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                      <h4 className="concept-header" style={{ marginRight: '35px' }}>{item.concept}</h4>
                      <button 
                        className="mindmap-control-btn" 
                        onClick={() => toggleSpeak(conceptSpeechText, speechId)}
                        title={activeSpeech === speechId ? "Stop Reading" : "Read Concept"}
                        style={{ width: '28px', height: '28px', minHeight: '28px', padding: 0, position: 'absolute', top: '12px', right: '12px' }}
                      >
                        {activeSpeech === speechId ? <VolumeX size={12} style={{ color: 'var(--danger)' }} /> : <Volume2 size={12} />}
                      </button>
                    </div>
                    {item.definition && <p className="concept-def" style={{ marginTop: '6px' }}><Latex>{item.definition}</Latex></p>}
                    {item.explanation && <p className="concept-expl"><Latex>{item.explanation}</Latex></p>}
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Mnemonics Generation Action Block */}
        {keyConcepts.length > 0 && (
          <div className="glass-panel" style={{ padding: '2rem' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '15px' }}>
              <div>
                <h3 style={{ fontSize: '1.1rem', fontWeight: 700, display: 'flex', alignItems: 'center', gap: '8px', margin: 0 }}>
                  <Brain size={18} style={{ color: 'var(--accent)' }} />
                  AI Mnemonic & Memory Palace Builder
                </h3>
                <p style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', marginTop: '4px', margin: 0 }}>Create acronyms or associative memory cues for your list of key terms.</p>
              </div>
              
              <button 
                className={`btn btn-primary ${loadingMnemonics ? 'btn-disabled' : ''}`}
                onClick={handleGenerateMnemonics}
                disabled={loadingMnemonics}
                style={{ padding: '8px 16px', fontSize: '0.8rem', minHeight: 'auto' }}
              >
                {loadingMnemonics ? (
                  <>
                    <Loader2 className="spinner" size={12} style={{ marginRight: '6px' }} /> Building Mnemonics...
                  </>
                ) : (
                  <>
                    Build Memory Cues
                  </>
                )}
              </button>
            </div>

            {mnemonicError && (
              <div style={{ display: 'flex', gap: '8px', alignItems: 'center', color: 'var(--danger)', fontSize: '0.85rem', background: 'rgba(239, 68, 68, 0.05)', padding: '10px 14px', borderRadius: '8px', border: '1px solid rgba(239, 68, 68, 0.1)', marginTop: '1rem' }}>
                <AlertCircle size={16} />
                <span>{mnemonicError}</span>
              </div>
            )}

            {mnemonics.length > 0 && (
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '15px', marginTop: '1.5rem' }}>
                {mnemonics.map((m, idx) => (
                  <div key={idx} className="concept-card glass-panel" style={{ background: 'rgba(255,255,255,0.01)', border: '1px solid rgba(168, 85, 247, 0.2)' }}>
                    <h4 style={{ fontSize: '0.95rem', color: 'var(--text-primary)', fontWeight: 700, margin: 0 }}>{m.term}</h4>
                    {m.acronym && <p style={{ fontSize: '1.1rem', color: 'var(--accent)', fontWeight: 800, margin: '6px 0 2px' }}>{m.acronym}</p>}
                    <p style={{ fontSize: '0.9rem', color: 'var(--text-secondary)', fontWeight: 600, fontStyle: 'italic', margin: '4px 0 0' }}>"{m.phrase}"</p>
                    <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginTop: '6px', lineHeight: '1.4', margin: '6px 0 0' }}>{m.description}</p>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Bullet Points / Key Takeaways */}
        {bulletPoints.length > 0 && (
          <div className="glass-panel" style={{ padding: '2rem' }}>
            <h3 className="guide-section-title">
              <CheckSquare className="logo-icon" size={18} style={{ background: 'rgba(16, 185, 129, 0.1)', color: 'var(--secondary)', border: '1px solid rgba(16, 185, 129, 0.2)' }} />
              Core Takeaways
            </h3>
            <ul className="bullets-list">
              {bulletPoints.map((bullet, idx) => {
                const speechId = `bullet-${idx}`;
                return (
                  <li key={idx} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '15px' }}>
                    <span style={{ flex: 1 }}><Latex>{bullet}</Latex></span>
                    <button 
                      className="mindmap-control-btn" 
                      onClick={() => toggleSpeak(bullet, speechId)}
                      title={activeSpeech === speechId ? "Stop Reading" : "Read Takeaway"}
                      style={{ width: '28px', height: '28px', flexShrink: 0, padding: 0 }}
                    >
                      {activeSpeech === speechId ? <VolumeX size={12} style={{ color: 'var(--danger)' }} /> : <Volume2 size={12} />}
                    </button>
                  </li>
                );
              })}
            </ul>
          </div>
        )}

        {/* Study Tips & Mnemonics */}
        {studyTips.length > 0 && (
          <div>
            <h3 className="guide-section-title">
              <Lightbulb className="logo-icon" size={18} style={{ background: 'rgba(245, 158, 11, 0.1)', color: 'var(--warning)', border: '1px solid rgba(245, 158, 11, 0.2)' }} />
              Study Tips & Retention Mnemonics
            </h3>
            <div className="tips-container">
              {studyTips.map((tip, idx) => (
                <div key={idx} className="tip-card glass-panel">
                  <Lightbulb className="tip-card-icon" size={18} />
                  <p className="tip-text"><Latex>{tip}</Latex></p>
                </div>
              ))}
            </div>
          </div>
        )}

      </div>
    </div>
  );
}
