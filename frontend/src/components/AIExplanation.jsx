import { useState, useEffect } from 'react';

export default function AIExplanation({ explanation, loading }) {
  const [displayText, setDisplayText] = useState('');
  const [isTyping, setIsTyping] = useState(false);

  useEffect(() => {
    if (!explanation?.explanation) {
      setDisplayText('');
      return;
    }

    const fullText = explanation.explanation;
    setIsTyping(true);
    setDisplayText('');

    let i = 0;
    const interval = setInterval(() => {
      if (i < fullText.length) {
        setDisplayText(fullText.slice(0, i + 1));
        i++;
      } else {
        clearInterval(interval);
        setIsTyping(false);
      }
    }, 15);

    return () => clearInterval(interval);
  }, [explanation]);

  if (!explanation && !loading) return null;

  return (
    <div className="glass-card-static p-5 fade-in-up">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-sm font-bold text-text-primary flex items-center gap-2">
          <span className="w-8 h-8 rounded-lg bg-accent-cyan/20 flex items-center justify-center text-sm">🤖</span>
          AI Decision Explanation
        </h3>
        {explanation && (
          <span className={`badge ${
            explanation.source === 'groq_ai' ? 'badge-blue' : 'badge-amber'
          } text-[10px]`}>
            {explanation.source === 'groq_ai'
              ? `⚡ ${explanation.model || 'Groq AI'}`
              : '📋 Rule-based'}
          </span>
        )}
      </div>

      {loading ? (
        <div className="flex items-center gap-3 py-4">
          <div className="spinner" />
          <span className="text-sm text-text-secondary">Generating AI explanation...</span>
        </div>
      ) : (
        <div className="bg-bg-input rounded-xl p-4">
          <p className={`text-sm text-text-secondary leading-relaxed ${isTyping ? 'typing-cursor' : ''}`}>
            {displayText}
          </p>
        </div>
      )}
    </div>
  );
}
