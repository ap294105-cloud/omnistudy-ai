import React, { useState, useEffect, useRef } from 'react';
import { ChevronLeft, ChevronRight, CheckCircle2, RotateCcw, HelpCircle, Eye, Volume2, VolumeX, Calendar } from 'lucide-react';

function readCourseReviews(courseId) {
  try {
    const parsed = JSON.parse(localStorage.getItem(`study_reviews_${courseId}`));
    return parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? parsed : {};
  } catch {
    return {};
  }
}

function isCardDue(review, nowMs) {
  if (!review || review.nextReviewDate == null) return true;
  const dueMs = new Date(review.nextReviewDate).getTime();
  return Number.isNaN(dueMs) ? true : dueMs <= nowMs;
}

export default function Flashcards({ data, courseId }) {
  const cards = Array.isArray(data)
    ? data
        .filter(c => c && (typeof c.question === 'string' || typeof c.answer === 'string'))
        .map((c, idx) => ({
          ...c,
          id: c.id !== undefined && c.id !== null && String(c.id).trim() !== '' ? String(c.id) : `fc-${idx}`
        }))
    : [];
  const advanceTimerRef = useRef(null);
  
  // Spaced Repetition Scheduling States
  const [cardReviews, setCardReviews] = useState(() => readCourseReviews(courseId));

  // Toggle for spaced rep filtering
  const [filterDueToday, setFilterDueToday] = useState(false);
  const [activeSpeech, setActiveSpeech] = useState(null);

  const [currentIndex, setCurrentIndex] = useState(0);
  const [isFlipped, setIsFlipped] = useState(false);

  // Reload reviews from storage when switching notebooks without overwriting the target notebook
  useEffect(() => {
    setCardReviews(readCourseReviews(courseId));
    setCurrentIndex(0);
    setIsFlipped(false);
    if (advanceTimerRef.current) {
      clearTimeout(advanceTimerRef.current);
      advanceTimerRef.current = null;
    }
  }, [courseId]);

  const updateCardReviews = (updater) => {
    setCardReviews(prev => {
      const next = typeof updater === 'function' ? updater(prev) : updater;
      try {
        localStorage.setItem(`study_reviews_${courseId}`, JSON.stringify(next));
      } catch (err) {
        console.error('Failed to persist flashcard reviews', err);
      }
      return next;
    });
  };

  // If filtering due today, filter cards
  const nowMs = Date.now();
  const filteredCards = filterDueToday
    ? cards.filter(card => isCardDue(cardReviews[card.id], nowMs))
    : cards;

  // Reset current index if it overflows due to list size changes
  useEffect(() => {
    if (currentIndex >= filteredCards.length) {
      setCurrentIndex(0);
    }
  }, [filteredCards, currentIndex]);

  // Clear pending advance timer on unmount
  useEffect(() => {
    return () => {
      if (advanceTimerRef.current) {
        clearTimeout(advanceTimerRef.current);
      }
    };
  }, []);

  // Cancel speech on card change or unmount
  useEffect(() => {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
    setActiveSpeech(null);
    return () => {
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, [currentIndex]);

  const toggleSpeak = (text, id, event) => {
    event.stopPropagation(); // Prevent card flip on speak button click!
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

  const handleMarkConfidence = (status) => {
    if (advanceTimerRef.current) return;
    const card = filteredCards[currentIndex];
    if (!card) return;

    const now = Date.now();
    const existingReview = cardReviews[card.id] || { easeFactor: 2.5, intervalDays: 0 };
    const easeFactor = Number.isFinite(existingReview.easeFactor) ? existingReview.easeFactor : 2.5;
    const intervalDays = Number.isFinite(existingReview.intervalDays) ? existingReview.intervalDays : 0;

    let nextInterval = 1;
    let nextEase = easeFactor;

    if (status === 'mastered') {
      if (intervalDays === 0) {
        nextInterval = 4; // 4 days for first mastery
      } else if (intervalDays === 4) {
        nextInterval = 7;
      } else {
        nextInterval = Math.round(intervalDays * easeFactor);
      }
      nextEase = Math.min(3.0, easeFactor + 0.15);
    } else {
      // Need review
      nextInterval = 1; // 1 day
      nextEase = Math.max(1.3, easeFactor - 0.2);
    }

    const nextReviewDate = now + nextInterval * 24 * 60 * 60 * 1000;
    const reviewRecord = {
      status,
      easeFactor: nextEase,
      intervalDays: nextInterval,
      nextReviewDate,
      lastStudied: now
    };

    const wasDueFilter = filterDueToday;
    const currentLen = filteredCards.length;
    setIsFlipped(false);

    advanceTimerRef.current = setTimeout(() => {
      advanceTimerRef.current = null;
      updateCardReviews(prev => ({
        ...prev,
        [card.id]: reviewRecord
      }));
      if (wasDueFilter) {
        // Removing this card from the due queue shifts the next card into currentIndex
        const nextLen = Math.max(0, currentLen - 1);
        setCurrentIndex(prev => (nextLen === 0 ? 0 : Math.min(prev, nextLen - 1)));
      } else {
        const maxIdx = Math.max(0, currentLen - 1);
        setCurrentIndex(prev => (prev < maxIdx ? prev + 1 : prev));
      }
    }, 300);
  };

  const handleNext = () => {
    if (currentIndex < filteredCards.length - 1) {
      setCurrentIndex(currentIndex + 1);
      setIsFlipped(false);
    }
  };

  const handlePrev = () => {
    if (currentIndex > 0) {
      setCurrentIndex(currentIndex - 1);
      setIsFlipped(false);
    }
  };

  if (cards.length === 0) {
    return (
      <div className="empty-state">
        <div className="empty-state-icon"><HelpCircle size={40} /></div>
        <h3 className="empty-state-title">No Flashcards Available</h3>
        <p className="empty-state-desc">Input study notes and generate flashcards to start learning.</p>
      </div>
    );
  }

  // Study complete (due queue empty)
  if (filteredCards.length === 0) {
    return (
      <div className="view-container">
        <div className="flashcards-layout" style={{ gap: '15px' }}>
          <div style={{ display: 'flex', gap: '10px', width: '100%' }}>
            <button className="btn btn-primary" onClick={() => setFilterDueToday(false)}>
              Show All Cards ({cards.length})
            </button>
          </div>
          
          <div className="empty-state glass-panel" style={{ padding: '3.5rem 2rem', width: '100%', textAlign: 'center' }}>
            <div className="logo-icon" style={{ background: 'rgba(16, 185, 129, 0.1)', color: 'var(--secondary)', border: '1px solid rgba(16, 185, 129, 0.2)', width: '60px', height: '60px', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 1rem', borderRadius: '50%' }}>
              <CheckCircle2 size={32} />
            </div>
            <h3 className="empty-state-title" style={{ fontSize: '1.4rem' }}>Anki Review Complete!</h3>
            <p className="empty-state-desc" style={{ maxWidth: '450px', margin: '0.5rem auto' }}>
              Awesome work! There are no cards due for review in this course today. Come back tomorrow or select <strong>"Show All Cards"</strong> to read ahead.
            </p>
          </div>
        </div>
      </div>
    );
  }

  const currentCard = filteredCards[currentIndex];
  const currentReview = cardReviews[currentCard.id] || { status: 'new', intervalDays: 0 };

  // Stats
  const masteredCount = cards.filter(c => cardReviews[c.id]?.status === 'mastered').length;
  const reviewingCount = cards.filter(c => cardReviews[c.id]?.status === 'review').length;
  const remainingCount = cards.length - masteredCount - reviewingCount;
  const progressPercent = Math.round((masteredCount / cards.length) * 100);

  return (
    <div className="view-container">
      <div className="flashcards-layout">
        
        {/* Spaced repetition toggle switches */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', width: '100%', marginBottom: '10px', gap: '10px' }}>
          <div style={{ display: 'flex', gap: '8px' }}>
            <button 
              className={`btn ${!filterDueToday ? 'btn-primary' : 'btn-secondary'}`}
              style={{ padding: '6px 12px', fontSize: '0.8rem' }}
              onClick={() => { setFilterDueToday(false); setCurrentIndex(0); }}
            >
              All Cards ({cards.length})
            </button>
            <button 
              className={`btn ${filterDueToday ? 'btn-primary' : 'btn-secondary'}`}
              style={{ padding: '6px 12px', fontSize: '0.8rem', display: 'flex', alignItems: 'center', gap: '4px' }}
              onClick={() => { setFilterDueToday(true); setCurrentIndex(0); }}
            >
              <Calendar size={12} />
              Due Today ({cards.filter(c => isCardDue(cardReviews[c.id], nowMs)).length})
            </button>
          </div>
          
          <button 
            className="btn btn-secondary" 
            style={{ padding: '6px 12px', fontSize: '0.8rem' }}
            onClick={() => {
              if (confirm("Reset spaced repetition history for this notebook?")) {
                updateCardReviews({});
                setCurrentIndex(0);
              }
            }}
          >
            <RotateCcw size={12} style={{ marginRight: '4px' }} /> Clear Memory
          </button>
        </div>

        {/* Progress header */}
        <div style={{ width: '100%', display: 'flex', flexDirection: 'column', gap: '8px' }}>
          <div className="deck-status-counters">
            <span style={{ fontWeight: 600 }}>Card {currentIndex + 1} of {filteredCards.length}</span>
            <div className="status-counter-group">
              <span className="status-counter-item" style={{ color: 'var(--secondary)' }}>
                <CheckCircle2 size={14} /> {masteredCount} Mastered
              </span>
              <span className="status-counter-item" style={{ color: 'var(--warning)' }}>
                <RotateCcw size={14} /> {reviewingCount} Reviewing
              </span>
              <span className="status-counter-item">
                <HelpCircle size={14} /> {remainingCount} New
              </span>
            </div>
          </div>
          <div className="deck-progress-bar">
            <div className="deck-progress-fill" style={{ width: `${progressPercent}%` }}></div>
          </div>
        </div>

        {/* 3D Flashcard Stage */}
        <div className="flashcard-stage">
          <div 
            className={`flashcard-container ${isFlipped ? 'flipped' : ''}`}
            onClick={() => setIsFlipped(!isFlipped)}
          >
            {/* Front of card */}
            <div className="flashcard-face flashcard-front">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span className="flashcard-tag" style={{ 
                  background: currentReview.status === 'mastered' ? 'rgba(16, 185, 129, 0.1)' : currentReview.status === 'review' ? 'rgba(245, 158, 11, 0.1)' : 'rgba(99, 102, 241, 0.1)',
                  color: currentReview.status === 'mastered' ? 'var(--secondary)' : currentReview.status === 'review' ? 'var(--warning)' : 'var(--primary)'
                }}>
                  {currentReview.status === 'mastered' ? `Mastered (Interval: ${currentReview.intervalDays}d)` : currentReview.status === 'review' ? 'Reviewing' : 'New Card'}
                </span>
                
                <button 
                  className="mindmap-control-btn"
                  onClick={(e) => toggleSpeak(currentCard.question, `fc-q-${currentIndex}`, e)}
                  title={activeSpeech === `fc-q-${currentIndex}` ? "Stop Reading" : "Read Question"}
                  style={{ width: '28px', height: '28px', padding: 0 }}
                >
                  {activeSpeech === `fc-q-${currentIndex}` ? <VolumeX size={12} style={{ color: 'var(--danger)' }} /> : <Volume2 size={12} />}
                </button>
              </div>
              <p className="flashcard-text">{currentCard.question}</p>
              <div className="flashcard-hint">
                <Eye size={14} /> View Answer (or click to flip)
              </div>
            </div>

            {/* Back of card */}
            <div className="flashcard-face flashcard-back">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span className="flashcard-tag">Answer</span>
                <button 
                  className="mindmap-control-btn"
                  onClick={(e) => toggleSpeak(currentCard.answer, `fc-a-${currentIndex}`, e)}
                  title={activeSpeech === `fc-a-${currentIndex}` ? "Stop Reading" : "Read Answer"}
                  style={{ width: '28px', height: '28px', padding: 0 }}
                >
                  {activeSpeech === `fc-a-${currentIndex}` ? <VolumeX size={12} style={{ color: 'var(--danger)' }} /> : <Volume2 size={12} />}
                </button>
              </div>
              <p className="flashcard-text" style={{ fontSize: '1.2rem', fontWeight: 500 }}>
                {currentCard.answer}
              </p>
              <div className="flashcard-hint" style={{ color: 'var(--accent)' }}>
                <RotateCcw size={14} /> View Question (or click to flip)
              </div>
            </div>
          </div>
        </div>

        {/* Navigation & Evaluation Action Buttons */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem', width: '100%' }}>
          {isFlipped ? (
            <div className="flashcard-actions">
              <button 
                className="btn btn-secondary" 
                style={{ border: '1px solid rgba(245, 158, 11, 0.3)', color: 'var(--warning)' }}
                onClick={(e) => { e.stopPropagation(); handleMarkConfidence('review'); }}
              >
                Need Review (Review tomorrow)
              </button>
              <button 
                className="btn btn-secondary" 
                style={{ border: '1px solid rgba(16, 185, 129, 0.3)', color: 'var(--secondary)' }}
                onClick={(e) => { e.stopPropagation(); handleMarkConfidence('mastered'); }}
              >
                Got It! (Review in {currentReview.intervalDays === 0 ? '4' : currentReview.intervalDays === 4 ? '7' : Math.round(currentReview.intervalDays * (currentReview.easeFactor || 2.5))} days)
              </button>
            </div>
          ) : (
            <div style={{ height: '48px', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--text-muted)', fontSize: '0.9rem' }}>
              Flip the card to evaluate your recall
            </div>
          )}

          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', width: '100%' }}>
            <button 
              className={`btn btn-secondary ${currentIndex === 0 ? 'btn-disabled' : ''}`}
              onClick={handlePrev}
              disabled={currentIndex === 0}
            >
              <ChevronLeft size={16} /> Prev
            </button>

            <span style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>
              Recall Status: {currentReview.status.toUpperCase()}
            </span>

            <button 
              className={`btn btn-secondary ${currentIndex === filteredCards.length - 1 ? 'btn-disabled' : ''}`}
              onClick={handleNext}
              disabled={currentIndex === filteredCards.length - 1}
            >
              Next <ChevronRight size={16} />
            </button>
          </div>
        </div>

      </div>
    </div>
  );
}
