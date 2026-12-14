import React, { useState, useEffect } from 'react';
import { Check, X, RotateCcw, ArrowRight, HelpCircle } from 'lucide-react';

export default function Quiz({ data }) {
  const questions = Array.isArray(data)
    ? data.filter(q => q && typeof q.question === 'string' && q.question.trim() && Array.isArray(q.options) && q.options.length > 0)
    : [];
  const [currentIdx, setCurrentIdx] = useState(0);
  const [selectedOption, setSelectedOption] = useState(null);
  const [score, setScore] = useState(0);
  const [showResults, setShowResults] = useState(false);

  // Reset quiz progress whenever the generated quiz or active notebook changes
  useEffect(() => {
    setCurrentIdx(0);
    setSelectedOption(null);
    setScore(0);
    setShowResults(false);
  }, [data]);

  if (questions.length === 0) {
    return (
      <div className="empty-state">
        <div className="empty-state-icon"><HelpCircle size={40} /></div>
        <h3 className="empty-state-title">No Quiz Questions Available</h3>
        <p className="empty-state-desc">Input study notes and generate a quiz to test your knowledge.</p>
      </div>
    );
  }

  const safeIdx = currentIdx < questions.length ? currentIdx : 0;
  const currentQuestion = questions[safeIdx];
  const options = Array.isArray(currentQuestion?.options) ? currentQuestion.options : [];
  const correctIdx = Number.isInteger(currentQuestion?.correctAnswer) &&
    currentQuestion.correctAnswer >= 0 &&
    currentQuestion.correctAnswer < options.length
    ? currentQuestion.correctAnswer
    : 0;
  const totalQuestions = questions.length;
  
  const handleOptionClick = (optionIndex) => {
    if (selectedOption !== null) return; // Answer already submitted

    const isCorrect = optionIndex === correctIdx;
    setSelectedOption(optionIndex);

    if (isCorrect) {
      setScore(prev => prev + 1);
    }
  };

  const handleNext = () => {
    setSelectedOption(null);
    if (safeIdx < totalQuestions - 1) {
      setCurrentIdx(safeIdx + 1);
    } else {
      setShowResults(true);
    }
  };

  const handleRestart = () => {
    setCurrentIdx(0);
    setSelectedOption(null);
    setScore(0);
    setShowResults(false);
  };

  // Status computation
  const isAnswered = selectedOption !== null;
  const progressPercent = Math.round(((safeIdx + (isAnswered ? 1 : 0)) / totalQuestions) * 100);

  if (showResults) {
    const finalPercent = Math.round((score / totalQuestions) * 100);
    let gradeFeedback = "Needs Review";
    let gradeColor = "var(--danger)";
    
    if (finalPercent >= 80) {
      gradeFeedback = "Mastery Achieved! Excellent!";
      gradeColor = "var(--secondary)";
    } else if (finalPercent >= 50) {
      gradeFeedback = "Good job! A bit more study will make it perfect.";
      gradeColor = "var(--warning)";
    }

    return (
      <div className="view-container">
        <div className="quiz-layout">
          <div className="quiz-results-card glass-panel">
            <h3 style={{ fontSize: '1.8rem', fontWeight: 800, marginBottom: '0.5rem' }}>Quiz Completed</h3>
            
            <div className="results-score-circle" style={{ borderColor: gradeColor }}>
              <span className="results-score-num">{score}</span>
              <span className="results-score-total">out of {totalQuestions}</span>
            </div>

            <p style={{ fontSize: '1.1rem', color: gradeColor, fontWeight: 600, marginTop: '0.5rem' }}>
              {gradeFeedback}
            </p>
            
            <p style={{ color: 'var(--text-secondary)', fontSize: '0.95rem', maxWidth: '400px', lineHeight: '1.6' }}>
              You got {score} out of {totalQuestions} correct ({finalPercent}%). Review the study guide or ask the AI companion questions about topics you missed.
            </p>

            <button className="btn btn-primary" onClick={handleRestart} style={{ marginTop: '1rem' }}>
              <RotateCcw size={16} /> Try Again
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="view-container">
      <div className="quiz-layout">
        
        {/* Progress indicator */}
        <div style={{ width: '100%', display: 'flex', flexDirection: 'column', gap: '8px' }}>
          <div className="quiz-header">
            <span>Question {safeIdx + 1} of {totalQuestions}</span>
            <span>Score: {score}</span>
          </div>
          <div className="quiz-progress-bar">
            <div className="quiz-progress-fill" style={{ width: `${progressPercent}%` }}></div>
          </div>
        </div>

        {/* Question card */}
        <div className="quiz-card glass-panel">
          <p className="quiz-question">{currentQuestion.question}</p>

          <div className="options-container">
            {options.map((option, idx) => {
              let btnClass = "";
              let icon = null;

              if (isAnswered) {
                if (idx === correctIdx) {
                  btnClass = "correct";
                  icon = <Check size={16} style={{ color: 'var(--secondary)' }} />;
                } else if (idx === selectedOption) {
                  btnClass = "incorrect";
                  icon = <X size={16} style={{ color: 'var(--danger)' }} />;
                }
              }

              return (
                <button
                  key={idx}
                  className={`option-button ${btnClass}`}
                  onClick={() => handleOptionClick(idx)}
                  disabled={isAnswered}
                >
                  <span>{option}</span>
                  {icon}
                </button>
              );
            })}
          </div>

          {/* Explanation panel */}
          {isAnswered && (
            <div className={`quiz-feedback ${selectedOption === correctIdx ? 'success' : 'error'}`}>
              <div className="feedback-title">
                {selectedOption === correctIdx ? (
                  <>
                    <Check size={16} style={{ color: 'var(--secondary)' }} />
                    <span className="correct">Correct!</span>
                  </>
                ) : (
                  <>
                    <X size={16} style={{ color: 'var(--danger)' }} />
                    <span className="incorrect">Incorrect</span>
                  </>
                )}
              </div>
              <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', lineHeight: 1.5 }}>
                {currentQuestion.explanation || 'No explanation provided.'}
              </p>
            </div>
          )}

          {/* Next Button */}
          {isAnswered && (
            <button 
              className="btn btn-primary" 
              onClick={handleNext}
              style={{ alignSelf: 'flex-end', minWidth: '120px' }}
            >
              {safeIdx === totalQuestions - 1 ? 'See Results' : 'Next Question'}
              <ArrowRight size={16} />
            </button>
          )}
        </div>

      </div>
    </div>
  );
}
