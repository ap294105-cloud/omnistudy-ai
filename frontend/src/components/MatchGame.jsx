import React, { useState, useEffect, useCallback, useRef } from 'react';
import { HelpCircle, RefreshCw, Trophy, Clock, Check } from 'lucide-react';

function shuffleArray(items) {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

function getValidConcepts(data) {
  if (!Array.isArray(data?.keyConcepts)) return [];
  return data.keyConcepts.filter(
    item => item && typeof item.concept === 'string' && item.concept.trim() && typeof item.definition === 'string' && item.definition.trim()
  );
}

export default function MatchGame({ data }) {
  const keyConcepts = getValidConcepts(data);
  const errorTimerRef = useRef(null);
  
  const [deck, setDeck] = useState([]);
  const [selectedId, setSelectedId] = useState(null);
  const [matchedIds, setMatchedIds] = useState(new Set());
  const [errorIds, setErrorIds] = useState(new Set());
  const [gameStarted, setGameStarted] = useState(false);
  const [gameWon, setGameWon] = useState(false);
  const [seconds, setSeconds] = useState(0);
  const [matchesCount, setMatchesCount] = useState(0);

  // Initialize deck
  const initGame = useCallback(() => {
    if (errorTimerRef.current) {
      clearTimeout(errorTimerRef.current);
      errorTimerRef.current = null;
    }

    const concepts = getValidConcepts(data);
    if (concepts.length < 2) {
      setDeck([]);
      setSelectedId(null);
      setMatchedIds(new Set());
      setErrorIds(new Set());
      setSeconds(0);
      setMatchesCount(0);
      setGameStarted(false);
      setGameWon(false);
      return;
    }
    
    // Choose at most 4 random concepts
    const shuffled = shuffleArray(concepts);
    const selectedConcepts = shuffled.slice(0, Math.min(4, concepts.length));
    
    const termCards = selectedConcepts.map((item, idx) => ({
      id: `term-${idx}`,
      pairId: idx,
      type: 'term',
      content: item.concept
    }));

    const defCards = selectedConcepts.map((item, idx) => ({
      id: `def-${idx}`,
      pairId: idx,
      type: 'definition',
      content: item.definition
    }));

    // Merge and scramble
    const fullDeck = shuffleArray([...termCards, ...defCards]);
    setDeck(fullDeck);
    setSelectedId(null);
    setMatchedIds(new Set());
    setErrorIds(new Set());
    setSeconds(0);
    setMatchesCount(0);
    setGameStarted(true);
    setGameWon(false);
  }, [data]);

  useEffect(() => {
    initGame();
  }, [initGame]);

  useEffect(() => {
    return () => {
      if (errorTimerRef.current) {
        clearTimeout(errorTimerRef.current);
      }
    };
  }, []);

  // Timer Effect
  useEffect(() => {
    let interval = null;
    if (gameStarted && !gameWon) {
      interval = setInterval(() => {
        setSeconds(s => s + 1);
      }, 1000);
    }
    return () => clearInterval(interval);
  }, [gameStarted, gameWon]);

  // Win condition check
  useEffect(() => {
    if (gameStarted && matchedIds.size === deck.length && deck.length > 0) {
      setGameWon(true);
    }
  }, [matchedIds, deck, gameStarted]);

  const handleCardClick = (card) => {
    if (matchedIds.has(card.id) || errorIds.has(card.id) || gameWon) return;

    // If no card is selected
    if (selectedId === null) {
      setSelectedId(card.id);
      return;
    }

    // If clicking the same card, deselect
    if (selectedId === card.id) {
      setSelectedId(null);
      return;
    }

    // A second card is clicked. Find the first card
    const firstCard = deck.find(c => c.id === selectedId);
    if (!firstCard) {
      setSelectedId(card.id);
      return;
    }
    
    // Check if types match (cannot match term to term, or definition to definition)
    if (firstCard.type === card.type) {
      setSelectedId(card.id); // Switch selection
      return;
    }

    // Check if pairIds match
    if (firstCard.pairId === card.pairId) {
      // Correct Match!
      const newMatches = new Set(matchedIds);
      newMatches.add(firstCard.id);
      newMatches.add(card.id);
      setMatchedIds(newMatches);
      setMatchesCount(prev => prev + 1);
      setSelectedId(null);
    } else {
      // Wrong Match!
      const errorSet = new Set([firstCard.id, card.id]);
      setErrorIds(errorSet);
      setSelectedId(null);

      // Reset error outline after animation finishes
      if (errorTimerRef.current) {
        clearTimeout(errorTimerRef.current);
      }
      errorTimerRef.current = setTimeout(() => {
        errorTimerRef.current = null;
        setErrorIds(new Set());
      }, 800);
    }
  };

  if (keyConcepts.length < 2) {
    return (
      <div className="empty-state">
        <div className="empty-state-icon"><HelpCircle size={40} /></div>
        <h3 className="empty-state-title">Not Enough Concepts</h3>
        <p className="empty-state-desc">Generate study guides with at least 2 key terms to unlock the Match Game.</p>
      </div>
    );
  }

  return (
    <div className="view-container">
      <div className="match-game-layout glass-panel" style={{ padding: '2rem' }}>
        
        {/* Game Stats Header */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid var(--border-color)', paddingBottom: '1rem', marginBottom: '1.5rem' }}>
          <div>
            <h3 style={{ fontSize: '1.25rem', fontWeight: 700 }}>Concept Matcher</h3>
            <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>Pair terms on the left with their definitions</p>
          </div>
          
          <div style={{ display: 'flex', alignItems: 'center', gap: '20px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '0.9rem', color: 'var(--text-primary)' }}>
              <Clock size={16} style={{ color: 'var(--primary)' }} />
              <span>{seconds}s</span>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '0.9rem', color: 'var(--text-primary)' }}>
              <Check size={16} style={{ color: 'var(--secondary)' }} />
              <span>{matchesCount}/{deck.length / 2} Matches</span>
            </div>
            <button className="btn btn-secondary" onClick={initGame} style={{ padding: '6px 12px', fontSize: '0.8rem' }}>
              <RefreshCw size={14} /> Restart
            </button>
          </div>
        </div>

        {gameWon ? (
          <div className="game-won-panel" style={{ textAlign: 'center', padding: '3rem 1rem', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '1rem' }}>
            <div className="logo-icon" style={{ width: '60px', height: '60px', borderRadius: '50%', background: 'rgba(245, 158, 11, 0.1)', color: 'var(--warning)', border: '1px solid rgba(245, 158, 11, 0.2)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '2rem' }}>
              <Trophy size={30} />
            </div>
            <h3 style={{ fontSize: '1.8rem', fontWeight: 800, color: 'var(--text-primary)' }}>Genius Matched!</h3>
            <p style={{ color: 'var(--text-secondary)', maxWidth: '400px' }}>
              You successfully paired all concepts in <strong>{seconds} seconds</strong>! Excellent retention speed.
            </p>
            <button className="btn btn-primary" onClick={initGame} style={{ marginTop: '1rem' }}>
              Play Again
            </button>
          </div>
        ) : (
          <div className="match-grid" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '15px' }}>
            {deck.map((card) => {
              const isSelected = selectedId === card.id;
              const isMatched = matchedIds.has(card.id);
              const isError = errorIds.has(card.id);
              
              let cardClass = "match-card glass-panel";
              if (isSelected) cardClass += " selected";
              if (isMatched) cardClass += " matched";
              if (isError) cardClass += " error";

              return (
                <div 
                  key={card.id}
                  className={cardClass}
                  onClick={() => handleCardClick(card)}
                  style={{
                    padding: '1.2rem',
                    borderRadius: '12px',
                    cursor: isMatched ? 'default' : 'pointer',
                    minHeight: '120px',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    textAlign: 'center',
                    fontSize: card.type === 'term' ? '1rem' : '0.85rem',
                    fontWeight: card.type === 'term' ? 700 : 400,
                    color: isMatched ? 'rgba(255,255,255,0.25)' : 'var(--text-primary)',
                    border: isSelected 
                      ? '2px solid var(--primary)' 
                      : isMatched 
                      ? '2px solid rgba(16, 185, 129, 0.4)' 
                      : isError 
                      ? '2px solid var(--danger)' 
                      : '1px solid var(--border-color)',
                    background: isMatched 
                      ? 'rgba(16, 185, 129, 0.03)' 
                      : isSelected 
                      ? 'rgba(99, 102, 241, 0.05)' 
                      : isError 
                      ? 'rgba(239, 68, 68, 0.05)' 
                      : 'rgba(255,255,255,0.01)',
                    transition: 'all 0.2s ease',
                    transform: isSelected ? 'scale(1.02)' : 'none',
                    opacity: isMatched ? 0.4 : 1,
                    boxShadow: isSelected ? '0 0 15px rgba(99, 102, 241, 0.2)' : 'none'
                  }}
                >
                  <p>{card.content}</p>
                </div>
              );
            })}
          </div>
        )}

      </div>
    </div>
  );
}
