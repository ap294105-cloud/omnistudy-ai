import React, { useEffect, useRef } from 'react';

function renderMathNode(formula, displayMode, fallbackText) {
  const el = document.createElement(displayMode ? 'div' : 'span');
  el.className = displayMode ? 'katex-block-wrapper' : 'katex-inline-wrapper';
  if (displayMode) {
    el.style.margin = '1rem 0';
    el.style.overflowX = 'auto';
    el.style.textAlign = 'center';
  }
  try {
    window.katex.render(formula, el, { displayMode, throwOnError: false });
  } catch (err) {
    console.warn('KaTeX render fallback:', err);
    el.textContent = fallbackText;
  }
  return el;
}

export default function Latex({ children, style }) {
  const containerRef = useRef(null);

  useEffect(() => {
    if (!containerRef.current) return;

    const text = children == null ? '' : String(children);
    
    // Check if KaTeX library is loaded
    if (!window.katex) {
      containerRef.current.textContent = text;
      return;
    }

    // Split text by $$...$$ (block math) and $...$ (inline math)
    const parts = text.split(/(\$\$[\s\S]+?\$\$|\$.+?\$)/);
    
    containerRef.current.innerHTML = '';

    parts.forEach(part => {
      if (part.startsWith('$$') && part.endsWith('$$')) {
        const formula = part.slice(2, -2).trim();
        containerRef.current.appendChild(renderMathNode(formula, true, part));
      } else if (part.startsWith('$') && part.endsWith('$')) {
        const formula = part.slice(1, -1).trim();
        containerRef.current.appendChild(renderMathNode(formula, false, part));
      } else {
        const spanNode = document.createElement('span');
        spanNode.textContent = part;
        containerRef.current.appendChild(spanNode);
      }
    });
  }, [children]);

  return <span ref={containerRef} style={style} />;
}
