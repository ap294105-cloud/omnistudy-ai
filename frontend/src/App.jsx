import React, { useState, useEffect, useRef } from 'react';
import { 
  BookOpen, 
  Network, 
  HelpCircle, 
  Layers, 
  MessageSquare, 
  Sparkles, 
  AlertCircle,
  Cpu,
  FileText,
  UploadCloud,
  Loader2,
  Mic,
  Square,
  Gamepad2,
  Award,
  Clock
} from 'lucide-react';
import MindMap from './components/MindMap';
import StudyGuide from './components/StudyGuide';
import Flashcards from './components/Flashcards';
import Quiz from './components/Quiz';
import Chat from './components/Chat';
import MatchGame from './components/MatchGame';
import EssayGrader from './components/EssayGrader';
import PomodoroTimer from './components/PomodoroTimer';
import { MOCK_STUDY_PACKAGE, MOCK_CHAT_REPLY } from './utils/mockData';

const API_BASE = import.meta.env.VITE_API_BASE || "http://localhost:5000";

async function parseErrorMessage(res, fallbackMessage) {
  try {
    const errData = await res.json();
    return errData?.error || fallbackMessage;
  } catch {
    return `${fallbackMessage} (HTTP ${res.status})`;
  }
}

const EMPTY_GENERATED_DATA = {
  mindmap: null,
  guide: null,
  flashcards: null,
  quiz: null
};

function readInitialCourses() {
  try {
    const parsed = JSON.parse(localStorage.getItem('study_courses'));
    const valid = Array.isArray(parsed)
      ? parsed.filter(c => c && typeof c.id === 'string' && typeof c.name === 'string')
      : [];
    return valid.length > 0 ? valid : [{ id: 'default', name: 'Default Notebook' }];
  } catch {
    return [{ id: 'default', name: 'Default Notebook' }];
  }
}

function readCourseJson(key, fallback) {
  try {
    const parsed = JSON.parse(localStorage.getItem(key));
    return parsed ?? fallback;
  } catch {
    return fallback;
  }
}

export default function App() {
  const [isDemoMode, setIsDemoMode] = useState(false);
  
  // Course notebooks list state
  const [courses, setCourses] = useState(readInitialCourses);
  const [activeCourseId, setActiveCourseId] = useState(() => {
    const initialCourses = readInitialCourses();
    const savedId = localStorage.getItem('study_active_course_id');
    return initialCourses.some(c => c.id === savedId) ? savedId : initialCourses[0].id;
  });
  const activeCourseIdRef = useRef(activeCourseId);
  activeCourseIdRef.current = activeCourseId;

  const [notes, setNotes] = useState('');
  const [isConfigured, setIsConfigured] = useState(null);
  const [activeTab, setActiveTab] = useState(() => localStorage.getItem('study_active_tab') || 'guide');
  const [chatMessages, setChatMessages] = useState([]);
  const [isChatGenerating, setIsChatGenerating] = useState(false);
  
  // Structured generated data
  const [generatedData, setGeneratedData] = useState({
    mindmap: null,
    guide: null,
    flashcards: null,
    quiz: null
  });

  // Global loading states
  const [loading, setLoading] = useState({
    isGenerating: false,
    taskName: '',
    error: ''
  });

  // Advanced States
  const [pdfLoading, setPdfLoading] = useState(false);
  const [dragOver, setDragOver] = useState(false);
  
  // Dictation States
  const [isRecording, setIsRecording] = useState(false);
  const mediaRecorderRef = useRef(null);

  // Sync notebooks metadata
  useEffect(() => {
    localStorage.setItem('study_courses', JSON.stringify(courses));
  }, [courses]);

  useEffect(() => {
    localStorage.setItem('study_active_tab', activeTab);
  }, [activeTab]);

  // Load state when active notebook changes
  useEffect(() => {
    localStorage.setItem('study_active_course_id', activeCourseId);
    
    setNotes(localStorage.getItem(`study_notes_${activeCourseId}`) || '');
    
    const savedGenerated = readCourseJson(`study_generated_data_${activeCourseId}`, EMPTY_GENERATED_DATA);
    if (savedGenerated && typeof savedGenerated === 'object' && !Array.isArray(savedGenerated)) {
      setGeneratedData({
        mindmap: savedGenerated.mindmap ?? null,
        guide: savedGenerated.guide ?? null,
        flashcards: savedGenerated.flashcards ?? null,
        quiz: savedGenerated.quiz ?? null
      });
    } else {
      setGeneratedData(EMPTY_GENERATED_DATA);
    }

    const savedChat = readCourseJson(`study_chat_messages_${activeCourseId}`, []);
    setChatMessages(Array.isArray(savedChat) ? savedChat : []);
  }, [activeCourseId]);

  // Sync state modifications to current active course ID
  useEffect(() => {
    if (activeCourseId) {
      localStorage.setItem(`study_notes_${activeCourseId}`, notes);
    }
  }, [notes, activeCourseId]);

  useEffect(() => {
    if (activeCourseId) {
      localStorage.setItem(`study_generated_data_${activeCourseId}`, JSON.stringify(generatedData));
    }
  }, [generatedData, activeCourseId]);

  useEffect(() => {
    if (activeCourseId) {
      localStorage.setItem(`study_chat_messages_${activeCourseId}`, JSON.stringify(chatMessages));
    }
  }, [chatMessages, activeCourseId]);

  // Notebook modifiers
  const handleCreateCourse = () => {
    const name = prompt("Enter a name for the new notebook:");
    if (!name || !name.trim()) return;
    
    const newCourse = {
      id: `course_${Date.now()}`,
      name: name.trim()
    };
    
    setCourses(prev => [...prev, newCourse]);
    setActiveCourseId(newCourse.id);
  };

  const handleDeleteCourse = (idToDelete) => {
    if (courses.length <= 1) return;
    if (!confirm("Are you sure you want to delete this notebook and all its study material?")) return;
    
    const remaining = courses.filter(c => c.id !== idToDelete);
    setCourses(remaining);
    
    localStorage.removeItem(`study_notes_${idToDelete}`);
    localStorage.removeItem(`study_generated_data_${idToDelete}`);
    localStorage.removeItem(`study_chat_messages_${idToDelete}`);
    localStorage.removeItem(`study_reviews_${idToDelete}`);
    
    if (activeCourseId === idToDelete && remaining.length > 0) {
      setActiveCourseId(remaining[0].id);
    }
  };

  // Stop active microphone stream if component unmounts mid-recording
  useEffect(() => {
    return () => {
      const recorder = mediaRecorderRef.current;
      if (recorder) {
        if (recorder.state !== 'inactive') {
          recorder.stop();
        }
        recorder.stream?.getTracks().forEach(track => track.stop());
      }
    };
  }, []);

  // Dictation voice recorder
  const startRecording = async () => {
    if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === 'undefined') {
      setLoading(prev => ({ ...prev, error: "Audio recording is not supported in this browser." }));
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const recorder = new MediaRecorder(stream);
      const chunks = [];
      
      recorder.ondataavailable = (e) => {
        if (e.data && e.data.size > 0) {
          chunks.push(e.data);
        }
      };

      recorder.onstop = async () => {
        const targetCourseId = activeCourseIdRef.current;
        const mimeType = recorder.mimeType || 'audio/webm';
        const ext = mimeType.includes('wav') ? 'wav' : mimeType.includes('ogg') ? 'ogg' : 'webm';
        const audioBlob = new Blob(chunks, { type: mimeType });
        
        setPdfLoading(true); 
        setLoading(prev => ({ ...prev, error: "" }));

        const formData = new FormData();
        formData.append("file", audioBlob, `recording.${ext}`);

        try {
          const res = await fetch(`${API_BASE}/api/transcribe-audio`, {
            method: "POST",
            body: formData
          });

          if (!res.ok) {
            throw new Error(await parseErrorMessage(res, "Failed to transcribe audio."));
          }

          const data = await res.json();
          if (!data.text) {
            throw new Error("Could not transcribe any audio content.");
          }

          if (activeCourseIdRef.current === targetCourseId) {
            setNotes(prev => prev ? `${prev}\n\n${data.text}` : data.text);
          } else {
            const existing = localStorage.getItem(`study_notes_${targetCourseId}`) || '';
            localStorage.setItem(`study_notes_${targetCourseId}`, existing ? `${existing}\n\n${data.text}` : data.text);
          }
        } catch (err) {
          console.error(err);
          setLoading(prev => ({ ...prev, error: err.message || "Failed to transcribe audio." }));
        } finally {
          setPdfLoading(false);
        }
      };

      recorder.start();
      mediaRecorderRef.current = recorder;
      setIsRecording(true);
    } catch (err) {
      console.error("Recording failed to start", err);
      setLoading(prev => ({ ...prev, error: "Microphone access denied or audio device not found." }));
    }
  };

  const stopRecording = () => {
    const recorder = mediaRecorderRef.current;
    if (recorder && isRecording) {
      if (recorder.state !== 'inactive') {
        recorder.stop();
      }
      recorder.stream?.getTracks().forEach(track => track.stop());
      mediaRecorderRef.current = null;
      setIsRecording(false);
    }
  };

  // Sample notes for user convenience
  const sampleNotes = `Photosynthesis is a vital biological process used by plants, algae, and certain bacteria to harness energy from sunlight and turn it into chemical energy.

The process takes place in the chloroplasts, which are specialized organelles found in plant cells. Chloroplasts contain chlorophyll, a green pigment that absorbs light energy (specifically blue and red wavelengths, while reflecting green).

Photosynthesis occurs in two main stages:
1. Light-Dependent Reactions: These occur in the thylakoid membranes of the chloroplasts. Chlorophyll absorbs light energy, which is used to split water molecules (photolysis) into oxygen, protons, and electrons. Oxygen is released as a byproduct. The energy from light is converted into chemical energy stored in ATP (Adenosine Triphosphate) and NADPH (Nicotinamide Adenine Dinucleotide Phosphate).
2. The Calvin Cycle (Light-Independent Reactions): These occur in the stroma (the fluid-filled space outside the thylakoid membranes). The plant takes in Carbon Dioxide (CO2) from the atmosphere. Using the energy from ATP and NADPH generated in the first stage, CO2 is fixed and converted into glucose (a 6-carbon sugar) through a series of enzyme-catalyzed reactions. This chemical energy is used by the plant for growth and respiration.

The general chemical equation representing photosynthesis is:
6CO2 + 6H2O + Light Energy -> C6H12O6 + 6O2`;

  // Check backend config status on mount
  useEffect(() => {
    checkConfigStatus();
  }, []);

  const checkConfigStatus = async () => {
    try {
      const res = await fetch(`${API_BASE}/api/config-status`);
      const data = await res.json();
      setIsConfigured(data.status === 'configured');
    } catch (err) {
      console.error("Backend unreachable", err);
      setIsConfigured(false); // Fallback to missing key/offline panel
    }
  };

  // Handle PDF text extraction
  const handlePdfUpload = async (file) => {
    if (!file) return;
    if (file.type !== "application/pdf" && !file.name.toLowerCase().endsWith(".pdf")) {
      setLoading(prev => ({ ...prev, error: "Only PDF files are supported." }));
      return;
    }

    const targetCourseId = activeCourseIdRef.current;
    setPdfLoading(true);
    setLoading(prev => ({ ...prev, error: "" }));

    const formData = new FormData();
    formData.append("file", file);

    try {
      const res = await fetch(`${API_BASE}/api/parse-pdf`, {
        method: "POST",
        body: formData
      });

      if (!res.ok) {
        throw new Error(await parseErrorMessage(res, "Failed to extract text from PDF."));
      }

      const data = await res.json();
      if (!data.text) {
        throw new Error("No readable text found in PDF.");
      }

      if (activeCourseIdRef.current === targetCourseId) {
        setNotes(data.text);
      } else {
        localStorage.setItem(`study_notes_${targetCourseId}`, data.text);
      }
    } catch (err) {
      console.error(err);
      setLoading(prev => ({ ...prev, error: err.message || "Failed to parse PDF." }));
    } finally {
      setPdfLoading(false);
    }
  };

  // Handle Mind Map Concept Deep Dive expansion
  const handleExpandConcept = async (conceptId, conceptLabel) => {
    if (loading.isGenerating) return;

    const targetCourseId = activeCourseIdRef.current;
    const applyExpansion = (updater) => {
      if (activeCourseIdRef.current === targetCourseId) {
        setGeneratedData(updater);
      } else {
        const stored = readCourseJson(`study_generated_data_${targetCourseId}`, EMPTY_GENERATED_DATA);
        const updated = updater(stored);
        if (updated) {
          localStorage.setItem(`study_generated_data_${targetCourseId}`, JSON.stringify(updated));
        }
      }
    };

    setLoading({
      isGenerating: true,
      taskName: `Performing Deep Dive on "${conceptLabel}"...`,
      error: ''
    });

    if (isDemoMode) {
      setTimeout(() => {
        applyExpansion(prev => {
          if (!prev || !prev.mindmap) return prev;
          const mergedNodes = [...(prev.mindmap.nodes || [])];
          const mergedEdges = [...(prev.mindmap.edges || [])];
          const newId = `n-dive-${Date.now()}`;
          mergedNodes.push({
            id: newId,
            label: `${conceptLabel} Detail`,
            type: "detail",
            description: `Expanded sub-details for the concept of ${conceptLabel}.`
          });
          mergedEdges.push({ source: conceptId, target: newId });
          return {
            ...prev,
            mindmap: {
              nodes: mergedNodes,
              edges: mergedEdges
            }
          };
        });
        setLoading({
          isGenerating: false,
          taskName: '',
          error: ''
        });
      }, 600);
      return;
    }

    try {
      const res = await fetch(`${API_BASE}/api/expand-concept`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ notes, conceptId, conceptLabel })
      });

      if (!res.ok) {
        throw new Error(await parseErrorMessage(res, `Failed to expand concept "${conceptLabel}".`));
      }

      const expansionData = await res.json();

      // Merge new nodes and edges, preventing duplicates
      applyExpansion(prev => {
        if (!prev || !prev.mindmap) return prev;
        
        const existingNodes = prev.mindmap.nodes || [];
        const existingEdges = prev.mindmap.edges || [];
        
        const newNodes = expansionData.nodes || [];
        const newEdges = expansionData.edges || [];

        // Filter duplicates by id
        const mergedNodes = [...existingNodes];
        newNodes.forEach(node => {
          if (!mergedNodes.some(n => n.id === node.id)) {
            mergedNodes.push(node);
          }
        });

        // Filter duplicate edges by source + target
        const mergedEdges = [...existingEdges];
        newEdges.forEach(edge => {
          if (!mergedEdges.some(e => e.source === edge.source && e.target === edge.target)) {
            mergedEdges.push(edge);
          }
        });

        return {
          ...prev,
          mindmap: {
            nodes: mergedNodes,
            edges: mergedEdges
          }
        };
      });

      setLoading({
        isGenerating: false,
        taskName: '',
        error: ''
      });
    } catch (err) {
      console.error(err);
      setLoading({
        isGenerating: false,
        taskName: '',
        error: err.message || `Failed to expand concept "${conceptLabel}".`
      });
    }
  };

  // Generate all materials in parallel
  const handleGenerate = async () => {
    if (!notes.trim()) {
      setLoading(prev => ({ ...prev, error: "Please enter study notes first." }));
      return;
    }

    const targetCourseId = activeCourseIdRef.current;
    const sourceNotes = notes;

    setLoading({
      isGenerating: true,
      taskName: 'Analyzing text & generating study companion...',
      error: ''
    });

    setGeneratedData(EMPTY_GENERATED_DATA);
    setChatMessages([]);

    if (isDemoMode) {
      setTimeout(() => {
        const nextPackage = {
          mindmap: MOCK_STUDY_PACKAGE.mindmap,
          guide: MOCK_STUDY_PACKAGE.guide,
          flashcards: MOCK_STUDY_PACKAGE.flashcards,
          quiz: MOCK_STUDY_PACKAGE.quiz
        };
        if (activeCourseIdRef.current === targetCourseId) {
          setGeneratedData(nextPackage);
          setActiveTab('guide');
        } else {
          localStorage.setItem(`study_generated_data_${targetCourseId}`, JSON.stringify(nextPackage));
          localStorage.setItem(`study_chat_messages_${targetCourseId}`, JSON.stringify([]));
        }
        setLoading({
          isGenerating: false,
          taskName: '',
          error: ''
        });
      }, 700);
      return;
    }

    try {
      setLoading(prev => ({ ...prev, taskName: 'Crafting mind maps, study guides, flashcards & quizzes in a single query...' }));
      
      const res = await fetch(`${API_BASE}/api/generate`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ notes: sourceNotes, type: 'all' })
      });

      if (!res.ok) {
        throw new Error(await parseErrorMessage(res, "Failed to generate study companion."));
      }

      const packageData = await res.json();
      const nextPackage = {
        mindmap: packageData.mindmap ?? null,
        guide: packageData.guide ?? null,
        flashcards: packageData.flashcards ?? null,
        quiz: packageData.quiz ?? null
      };

      if (activeCourseIdRef.current === targetCourseId) {
        setGeneratedData(nextPackage);
        // Auto switch to study guide
        setActiveTab('guide');
      } else {
        localStorage.setItem(`study_generated_data_${targetCourseId}`, JSON.stringify(nextPackage));
        localStorage.setItem(`study_chat_messages_${targetCourseId}`, JSON.stringify([]));
      }
      
      setLoading({
        isGenerating: false,
        taskName: '',
        error: ''
      });
    } catch (err) {
      console.error(err);
      setLoading({
        isGenerating: false,
        taskName: '',
        error: err.message || "An error occurred during content generation."
      });
    }
  };

  // Handle chatbot messages
  const handleSendMessage = async (text) => {
    const targetCourseId = activeCourseIdRef.current;
    const newUserMessage = { role: 'user', content: text };
    const updatedMessages = [...chatMessages, newUserMessage];
    const requestMessages = updatedMessages
      .filter(m => !m.isError)
      .map(({ role, content }) => ({ role, content }));

    setChatMessages(updatedMessages);
    setIsChatGenerating(true);

    const appendReply = (assistantMsg) => {
      if (activeCourseIdRef.current === targetCourseId) {
        setChatMessages(prev => [...prev, assistantMsg]);
      } else {
        const stored = readCourseJson(`study_chat_messages_${targetCourseId}`, []);
        const next = [...(Array.isArray(stored) ? stored : []), newUserMessage, assistantMsg];
        localStorage.setItem(`study_chat_messages_${targetCourseId}`, JSON.stringify(next));
      }
    };

    if (isDemoMode) {
      setTimeout(() => {
        appendReply({ role: 'assistant', content: MOCK_CHAT_REPLY });
        setIsChatGenerating(false);
      }, 600);
      return;
    }

    try {
      const res = await fetch(`${API_BASE}/api/chat`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          notes,
          messages: requestMessages
        })
      });

      if (!res.ok) {
        throw new Error(await parseErrorMessage(res, "Failed to get response from AI Tutor."));
      }

      const data = await res.json();
      appendReply({ role: 'assistant', content: data.reply });
    } catch (err) {
      console.error(err);
      appendReply({
        role: 'assistant',
        isError: true,
        content: `⚠️ **Error**: ${err.message || "Failed to connect to the tutor service."}`
      });
    } finally {
      setIsChatGenerating(false);
    }
  };

  // Concept-clicked mindmap helper to pre-fill chat
  const handleAskAboutConcept = (conceptName) => {
    setActiveTab('chat');
    handleSendMessage(`Can you explain the concept of "${conceptName}" in more detail?`);
  };

  const isDataAvailable = Boolean(
    generatedData.guide ||
    generatedData.mindmap ||
    (Array.isArray(generatedData.flashcards) && generatedData.flashcards.length > 0) ||
    (Array.isArray(generatedData.quiz) && generatedData.quiz.length > 0)
  );

  return (
    <div className="app-container">
      {/* Background neon blobs */}
      <div className="bg-glow-blobs">
        <div className="blob blob-1"></div>
        <div className="blob blob-2"></div>
        <div className="blob blob-3"></div>
      </div>

      {/* Header */}
      <header className="app-header">
        <div className="logo">
          <div className="logo-icon">
            <Sparkles size={18} style={{ color: '#fff' }} />
          </div>
          <span className="logo-text">OmniStudy AI</span>
        </div>
        
        <div style={{ display: 'flex', alignItems: 'center', gap: '15px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', background: 'rgba(255,255,255,0.03)', padding: '6px 12px', borderRadius: '8px', border: '1px solid var(--border-color)' }}>
            <span style={{ fontSize: '0.8rem', color: isDemoMode ? 'var(--secondary)' : 'var(--text-muted)', fontWeight: 600 }}>Demo Mode</span>
            <input 
              type="checkbox" 
              checked={isDemoMode}
              onChange={(e) => {
                const enabled = e.target.checked;
                setIsDemoMode(enabled);
                if (enabled && !notes.trim()) {
                  setNotes(sampleNotes);
                }
              }}
              style={{ cursor: 'pointer', accentColor: 'var(--secondary)' }}
            />
          </div>
          <div className={`api-status-badge ${isConfigured ? 'configured' : 'missing'}`}>
            <Cpu size={14} />
            {isConfigured === null ? "Checking Server..." : isConfigured ? "Gemini Active" : "Server Config Needed"}
          </div>
          <button className="btn btn-secondary" style={{ padding: '6px 12px', fontSize: '0.8rem' }} onClick={checkConfigStatus}>
            Refresh Status
          </button>
        </div>
      </header>

      {/* Main split screen */}
      <main className="main-content">
        
        {/* Left Side: Notes editor and control */}
        <section className="sidebar glass-panel" style={{ borderLeft: 'none', borderTop: 'none', borderBottom: 'none', borderRadius: '0' }}>
          
          {/* Course Selector Section */}
          <div className="sidebar-section" style={{ borderBottom: '1px solid var(--border-color)', paddingBottom: '1rem', marginBottom: '1rem' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
              <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Study Notebooks</span>
              <button 
                className="btn btn-secondary" 
                style={{ padding: '2px 8px', fontSize: '0.75rem', minHeight: 'auto' }}
                onClick={handleCreateCourse}
              >
                + New
              </button>
            </div>
            
            <div style={{ display: 'flex', gap: '8px', overflowX: 'auto', paddingBottom: '4px' }}>
              {courses.map(course => (
                <div 
                  key={course.id}
                  onClick={() => setActiveCourseId(course.id)}
                  style={{
                    padding: '6px 12px',
                    borderRadius: '8px',
                    fontSize: '0.85rem',
                    cursor: 'pointer',
                    background: activeCourseId === course.id ? 'rgba(99, 102, 241, 0.15)' : 'rgba(255,255,255,0.02)',
                    border: activeCourseId === course.id ? '1px solid var(--primary)' : '1px solid var(--border-color)',
                    color: activeCourseId === course.id ? 'var(--text-primary)' : 'var(--text-secondary)',
                    transition: 'all 0.2s ease',
                    whiteSpace: 'nowrap',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '6px'
                  }}
                >
                  <FileText size={12} />
                  <span>{course.name}</span>
                  {courses.length > 1 && (
                    <span 
                      onClick={(e) => { e.stopPropagation(); handleDeleteCourse(course.id); }}
                      style={{ color: 'var(--text-muted)', paddingLeft: '4px', cursor: 'pointer' }}
                      title="Delete Notebook"
                    >
                      ×
                    </span>
                  )}
                </div>
              ))}
            </div>
          </div>
          <div className="sidebar-section">
            <h3 className="sidebar-title">Study Material Input</h3>
            <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', lineHeight: '1.5' }}>
              Upload your PDF notes or paste lecture slide transcripts to generate your dynamic study suite.
            </p>
          </div>

          {/* PDF Uploader Zone */}
          <div className="sidebar-section">
            <div 
              className={`file-upload-zone ${dragOver ? 'dragging' : ''}`}
              onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
              onDragLeave={() => setDragOver(false)}
              onDrop={(e) => {
                e.preventDefault();
                setDragOver(false);
                if (e.dataTransfer.files && e.dataTransfer.files[0]) {
                  handlePdfUpload(e.dataTransfer.files[0]);
                }
              }}
              onClick={() => document.getElementById('pdf-file-input').click()}
            >
              <input
                id="pdf-file-input"
                type="file"
                accept=".pdf"
                style={{ display: 'none' }}
                onChange={(e) => {
                  if (e.target.files && e.target.files[0]) {
                    handlePdfUpload(e.target.files[0]);
                  }
                  e.target.value = '';
                }}
                disabled={pdfLoading || loading.isGenerating}
              />
              
              {pdfLoading ? (
                <>
                  <Loader2 className="spinner" size={20} style={{ color: 'var(--primary)' }} />
                  <span className="file-upload-text" style={{ color: 'var(--primary)', fontWeight: 600 }}>Extracting PDF Text...</span>
                </>
              ) : (
                <>
                  <UploadCloud className="file-upload-icon" size={22} />
                  <span className="file-upload-text"><strong>Click to upload</strong> or drag PDF notes</span>
                </>
              )}
            </div>
          </div>

          <div className="sidebar-section" style={{ flex: 1, display: 'flex', flexDirection: 'column' }}>
            <textarea
              className="input-text input-textarea"
              placeholder="Paste study text here or upload PDF/speak above..."
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              style={{ flex: 1 }}
              disabled={loading.isGenerating || pdfLoading || isRecording}
            />
            <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: '6px', alignItems: 'center' }}>
              <button 
                className={`btn ${isRecording ? 'btn-danger' : 'btn-secondary'}`}
                style={{ padding: '6px 12px', fontSize: '0.75rem' }}
                onClick={isRecording ? stopRecording : startRecording}
                disabled={loading.isGenerating || pdfLoading}
              >
                {isRecording ? (
                  <>
                    <Square size={12} className="pulse" style={{ color: 'var(--danger)', marginRight: '4px' }} />
                    Stop Dictation
                  </>
                ) : (
                  <>
                    <Mic size={12} style={{ marginRight: '4px' }} />
                    Voice Dictate
                  </>
                )}
              </button>

              <button 
                className="btn btn-secondary" 
                style={{ padding: '6px 12px', fontSize: '0.75rem' }}
                onClick={() => setNotes(sampleNotes)}
                disabled={loading.isGenerating || pdfLoading || isRecording}
              >
                Insert Sample Notes
              </button>
            </div>
          </div>

          {loading.error && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', color: 'var(--danger)', fontSize: '0.85rem', background: 'rgba(239, 68, 68, 0.05)', padding: '10px 14px', borderRadius: '8px', border: '1px solid rgba(239, 68, 68, 0.1)' }}>
              <div style={{ display: 'flex', gap: '8px', alignItems: 'flex-start' }}>
                <AlertCircle size={16} style={{ flexShrink: 0, marginTop: '2px' }} />
                <span>{loading.error}</span>
              </div>
              {(loading.error.includes("429") || loading.error.toLowerCase().includes("quota") || loading.error.toLowerCase().includes("rate limit")) && (
                <button 
                  className="btn btn-secondary" 
                  style={{ alignSelf: 'flex-start', padding: '4px 8px', fontSize: '0.75rem', minHeight: 'auto', background: 'rgba(239, 68, 68, 0.1)', borderColor: 'rgba(239, 68, 68, 0.2)', color: 'var(--text-primary)' }}
                  onClick={() => {
                    setIsDemoMode(true);
                    if (!notes.trim()) {
                      setNotes(sampleNotes);
                    }
                    setLoading(prev => ({ ...prev, error: "" }));
                  }}
                >
                  Switch to Demo Mode
                </button>
              )}
            </div>
          )}

          <button 
            className={`btn btn-primary ${(!notes.trim() || loading.isGenerating || (isConfigured === false && !isDemoMode)) ? 'btn-disabled' : ''}`}
            onClick={handleGenerate}
            disabled={!notes.trim() || loading.isGenerating || (isConfigured === false && !isDemoMode)}
            style={{ width: '100%', padding: '14px 20px' }}
          >
            <Sparkles size={16} />
            {loading.isGenerating ? "Analyzing & Generating..." : "Generate Study Material"}
          </button>
        </section>

        {/* Right Side: Tab Workspace */}
        <section className="workspace">
          {/* Tab Bar */}
          <div className="tab-bar">
            <button 
              className={`tab-button ${activeTab === 'guide' ? 'active' : ''}`}
              onClick={() => setActiveTab('guide')}
            >
              <BookOpen size={16} />
              Study Guide
            </button>
            <button 
              className={`tab-button ${activeTab === 'mindmap' ? 'active' : ''}`}
              onClick={() => setActiveTab('mindmap')}
            >
              <Network size={16} />
              Concept Mind Map
            </button>
            <button 
              className={`tab-button ${activeTab === 'flashcards' ? 'active' : ''}`}
              onClick={() => setActiveTab('flashcards')}
            >
              <Layers size={16} />
              Flashcards
            </button>
            <button 
              className={`tab-button ${activeTab === 'quiz' ? 'active' : ''}`}
              onClick={() => setActiveTab('quiz')}
            >
              <HelpCircle size={16} />
              Practice Quiz
            </button>
            <button 
              className={`tab-button ${activeTab === 'chat' ? 'active' : ''}`}
              onClick={() => setActiveTab('chat')}
            >
              <MessageSquare size={16} />
              AI Tutor Chat
            </button>
            <button 
              className={`tab-button ${activeTab === 'match' ? 'active' : ''}`}
              onClick={() => setActiveTab('match')}
            >
              <Gamepad2 size={16} />
              Match Game
            </button>
            <button 
              className={`tab-button ${activeTab === 'grader' ? 'active' : ''}`}
              onClick={() => setActiveTab('grader')}
            >
              <Award size={16} />
              Essay Grader
            </button>
            <button 
              className={`tab-button ${activeTab === 'pomodoro' ? 'active' : ''}`}
              onClick={() => setActiveTab('pomodoro')}
            >
              <Clock size={16} />
              Focus Timer
            </button>
          </div>

          {/* Workspace Views */}
          <div className="tab-content">
            
            {/* Global Loader Overlay */}
            {loading.isGenerating && (
              <div className="loading-overlay">
                <div className="spinner"></div>
                <div style={{ textAlign: 'center' }}>
                  <div className="loading-text">{loading.taskName}</div>
                  <div style={{ color: 'var(--text-muted)', fontSize: '0.85rem', marginTop: '6px' }}>Structured JSON data is being compiled by Gemini AI</div>
                </div>
              </div>
            )}

            {/* Config warning panel (if server offline or missing key and Demo Mode is off) */}
            {isConfigured === false && !isDemoMode && (
              <div className="api-setup-panel glass-panel">
                <div style={{ display: 'flex', justifyContent: 'center' }}>
                  <AlertCircle size={48} style={{ color: 'var(--warning)' }} />
                </div>
                <h3 className="api-setup-title">Gemini API Key Required</h3>
                <p className="api-setup-desc">
                  To power live AI generation, provide a Gemini API Key in your backend <code>.env</code> file. 
                  If you don't have a key, obtain one from <a href="https://aistudio.google.com/" target="_blank" rel="noreferrer" style={{ color: 'var(--primary)', textDecoration: 'underline' }}>Google AI Studio</a>, or enable Demo Mode to explore offline.
                </p>
                <p className="api-setup-desc" style={{ fontWeight: 600 }}>
                  Add your key to <code>backend/.env</code> (or root <code>.env</code>) and restart or refresh status:
                </p>
                <div className="api-setup-code-block">
                  {`GEMINI_API_KEY=your_gemini_api_key_here`}
                </div>
                <div style={{ display: 'flex', gap: '10px', justifyContent: 'center', flexWrap: 'wrap' }}>
                  <button className="btn btn-primary" onClick={checkConfigStatus}>
                    Check Config Again
                  </button>
                  <button
                    className="btn btn-secondary"
                    onClick={() => {
                      setIsDemoMode(true);
                      if (!notes.trim()) {
                        setNotes(sampleNotes);
                      }
                    }}
                  >
                    Try Demo Mode Offline
                  </button>
                </div>
              </div>
            )}

            {/* Displaying actual content when configured (or Demo Mode active) and data loaded */}
            {(isConfigured !== false || isDemoMode) && (
              <>
                {!isDataAvailable ? (
                  <div className="empty-state">
                    <div className="empty-state-icon"><Sparkles size={40} style={{ color: 'var(--primary)' }} /></div>
                    <h3 className="empty-state-title">Ready to Learn?</h3>
                    <p className="empty-state-desc">
                      Type or paste your studying notes in the sidebar on the left, or use the **"Insert Sample Notes"** helper, then click **"Generate Study Material"** to create a custom study suite instantly!
                    </p>
                  </div>
                ) : (
                  <>
                    {activeTab === 'guide' && <StudyGuide data={generatedData.guide} notes={notes} apiBase={API_BASE} isDemoMode={isDemoMode} />}
                    {activeTab === 'mindmap' && <MindMap data={generatedData.mindmap} onAskAboutConcept={handleAskAboutConcept} onExpandConcept={handleExpandConcept} />}
                    {activeTab === 'flashcards' && <Flashcards data={generatedData.flashcards} courseId={activeCourseId} />}
                    {activeTab === 'quiz' && <Quiz data={generatedData.quiz} />}
                    {activeTab === 'chat' && <Chat messages={chatMessages} onSendMessage={handleSendMessage} isGenerating={isChatGenerating} />}
                    {activeTab === 'match' && <MatchGame data={generatedData.guide} />}
                    {activeTab === 'grader' && <EssayGrader courseId={activeCourseId} notes={notes} apiBase={API_BASE} isDemoMode={isDemoMode} />}
                    {activeTab === 'pomodoro' && <PomodoroTimer />}
                  </>
                )}
              </>
            )}

          </div>
        </section>

      </main>
    </div>
  );
}
