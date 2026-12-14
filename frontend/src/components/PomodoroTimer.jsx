import React, { useState, useEffect, useRef } from 'react';
import { Play, Pause, RotateCcw, CheckCircle, Coffee, Brain } from 'lucide-react';

const TIMES = {
  focus: 1500,       // 25m
  shortBreak: 300,   // 5m
  longBreak: 900     // 15m
};
const CIRCUMFERENCE = 2 * Math.PI * 45;

export default function PomodoroTimer() {
  const [mode, setMode] = useState('focus'); // 'focus', 'shortBreak', 'longBreak'
  const [secondsLeft, setSecondsLeft] = useState(TIMES.focus);
  const [isRunning, setIsRunning] = useState(false);
  const [completedSessions, setCompletedSessions] = useState(0);
  const [completionNotice, setCompletionNotice] = useState('');
  const endTimeRef = useRef(null);
  const secondsLeftRef = useRef(secondsLeft);
  secondsLeftRef.current = secondsLeft;

  useEffect(() => {
    if (!isRunning) {
      endTimeRef.current = null;
      return;
    }

    // Anchor countdown to wall-clock target time so background tab throttling cannot cause drift
    const startSeconds = secondsLeftRef.current > 0 ? secondsLeftRef.current : TIMES[mode];
    endTimeRef.current = Date.now() + startSeconds * 1000;

    const timer = setInterval(() => {
      if (!endTimeRef.current) return;
      const remaining = Math.max(0, Math.ceil((endTimeRef.current - Date.now()) / 1000));
      if (remaining === 0) {
        endTimeRef.current = null;
        setIsRunning(false);
        if (mode === 'focus') {
          setCompletedSessions(prev => prev + 1);
          setCompletionNotice('Focus session complete! Time for a short break.');
          setMode('shortBreak');
          setSecondsLeft(TIMES.shortBreak);
        } else {
          setCompletionNotice('Break complete! Ready to focus again?');
          setMode('focus');
          setSecondsLeft(TIMES.focus);
        }
        return;
      }
      setSecondsLeft(prev => (prev === remaining ? prev : remaining));
    }, 250);
    return () => clearInterval(timer);
  }, [isRunning, mode]);

  const switchMode = (newMode) => {
    setIsRunning(false);
    setCompletionNotice('');
    setMode(newMode);
    setSecondsLeft(TIMES[newMode]);
  };

  const toggleTimer = () => {
    if (!isRunning) {
      setCompletionNotice('');
    }
    setIsRunning(prev => !prev);
  };

  const resetTimer = () => {
    setIsRunning(false);
    setCompletionNotice('');
    setSecondsLeft(TIMES[mode]);
  };

  // Formatting helper
  const formatTime = (totalSeconds) => {
    const mins = Math.floor(totalSeconds / 60);
    const secs = totalSeconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  // Radial progress calculations
  const totalDuration = TIMES[mode];
  const progressRatio = secondsLeft / totalDuration;
  const strokeDashoffset = CIRCUMFERENCE - (CIRCUMFERENCE * progressRatio);
  const activeColor = mode === 'focus' ? 'var(--primary)' : 'var(--secondary)';

  return (
    <div className="view-container">
      <div className="match-game-layout glass-panel" style={{ padding: '3rem 2rem', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '2rem' }}>
        
        {/* Timer Type Selector */}
        <div style={{ display: 'flex', gap: '10px' }}>
          <button
            className={`btn ${mode === 'focus' ? 'btn-primary' : 'btn-secondary'}`}
            style={{ padding: '8px 16px', fontSize: '0.85rem' }}
            onClick={() => switchMode('focus')}
          >
            <Brain size={14} style={{ marginRight: '6px' }} /> Focus (25m)
          </button>
          <button
            className={`btn ${mode === 'shortBreak' ? 'btn-primary' : 'btn-secondary'}`}
            style={{ padding: '8px 16px', fontSize: '0.85rem' }}
            onClick={() => switchMode('shortBreak')}
          >
            <Coffee size={14} style={{ marginRight: '6px' }} /> Short Break (5m)
          </button>
          <button
            className={`btn ${mode === 'longBreak' ? 'btn-primary' : 'btn-secondary'}`}
            style={{ padding: '8px 16px', fontSize: '0.85rem' }}
            onClick={() => switchMode('longBreak')}
          >
            <Coffee size={14} style={{ marginRight: '6px' }} /> Long Break (15m)
          </button>
        </div>

        {/* Circular Countdown Arc SVG */}
        <div style={{ position: 'relative', width: '200px', height: '200px' }}>
          <svg className="timer-svg" width="200" height="200" viewBox="0 0 100 100">
            <circle
              className="timer-track"
              cx="50"
              cy="50"
              r="45"
              fill="none"
              stroke="rgba(255,255,255,0.03)"
              strokeWidth="4"
            />
            <circle
              className="timer-progress"
              cx="50"
              cy="50"
              r="45"
              fill="none"
              stroke={activeColor}
              strokeWidth="4"
              strokeDasharray={CIRCUMFERENCE}
              strokeDashoffset={strokeDashoffset}
              strokeLinecap="round"
              transform="rotate(-90 50 50)"
              style={{ transition: 'stroke-dashoffset 0.25s linear', filter: `drop-shadow(0 0 4px ${activeColor})` }}
            />
          </svg>
          
          <div style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center' }}>
            <h2 style={{ fontSize: '2.5rem', fontWeight: 900, color: 'var(--text-primary)', margin: 0 }}>
              {formatTime(secondsLeft)}
            </h2>
            <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.1em', marginTop: '4px' }}>
              {mode === 'focus' ? 'Focusing' : 'Breaking'}
            </span>
          </div>
        </div>

        {/* Action Controls */}
        <div style={{ display: 'flex', gap: '15px' }}>
          <button 
            className={`btn ${isRunning ? 'btn-secondary' : 'btn-primary'}`}
            style={{ width: '120px' }}
            onClick={toggleTimer}
          >
            {isRunning ? (
              <>
                <Pause size={16} style={{ marginRight: '6px' }} /> Pause
              </>
            ) : (
              <>
                <Play size={16} style={{ marginRight: '6px' }} /> Start
              </>
            )}
          </button>
          
          <button className="btn btn-secondary" onClick={resetTimer}>
            <RotateCcw size={16} /> Reset
          </button>
        </div>

        {/* Completion status logs */}
        {completionNotice && (
          <div style={{ color: 'var(--secondary)', fontSize: '0.9rem', background: 'rgba(16, 185, 129, 0.08)', padding: '8px 16px', borderRadius: '8px', border: '1px solid rgba(16, 185, 129, 0.25)' }}>
            {completionNotice}
          </div>
        )}

        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', color: 'var(--text-secondary)', fontSize: '0.9rem', background: 'rgba(255,255,255,0.02)', padding: '8px 16px', borderRadius: '8px', border: '1px solid var(--border-color)' }}>
          <CheckCircle size={14} style={{ color: 'var(--secondary)' }} />
          <span>Completed focus blocks today: <strong>{completedSessions}</strong></span>
        </div>

      </div>
    </div>
  );
}
