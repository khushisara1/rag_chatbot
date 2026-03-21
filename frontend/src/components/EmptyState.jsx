import { useApp } from '../store/AppContext'

const SUGGESTIONS = [
  'Summarize the main points of this document',
  'What are the key conclusions?',
  'List all important dates or numbers mentioned',
  'Explain the methodology used',
]

export default function EmptyState({ onSuggestion }) {
  const { state } = useApp()
  const { activeDocumentId, documents } = state

  const activeDoc = documents.find(d => d.id === activeDocumentId)

  return (
    <div className="empty-state">
      <div className="empty-state__icon">
        <SparkleIcon />
      </div>
      <h2 className="empty-state__title serif">
        {activeDoc ? `Chatting with "${activeDoc.filename}"` : 'Ask your documents anything'}
      </h2>
      <p className="empty-state__sub">
        {activeDoc
          ? `This document has ${activeDoc.chunk_count} indexed chunks. Ask me anything about it.`
          : documents.length === 0
            ? 'Upload a PDF from the sidebar to get started.'
            : `${documents.length} document${documents.length > 1 ? 's' : ''} indexed and ready.`
        }
      </p>

      {documents.length > 0 && (
        <div className="empty-state__suggestions">
          {SUGGESTIONS.map((s, i) => (
            <button
              key={i}
              className="suggestion"
              onClick={() => onSuggestion(s)}
              style={{ animationDelay: `${i * 60}ms` }}
            >
              {s}
            </button>
          ))}
        </div>
      )}

      <style>{`
        .empty-state {
          flex: 1; display: flex; flex-direction: column;
          align-items: center; justify-content: center;
          gap: 12px; padding: 40px 24px;
          animation: fadeIn 0.4s both;
        }
        .empty-state__icon {
          width: 52px; height: 52px;
          background: var(--accent-dim);
          border: 1px solid var(--accent-glow);
          border-radius: var(--radius-lg);
          display: flex; align-items: center; justify-content: center;
          color: var(--accent); margin-bottom: 4px;
        }
        .empty-state__title {
          font-size: 22px; font-weight: 400;
          color: var(--text-primary);
          text-align: center; max-width: 420px;
          line-height: 1.3;
        }
        .empty-state__sub {
          font-size: 14px; color: var(--text-secondary);
          text-align: center; max-width: 360px; line-height: 1.6;
        }
        .empty-state__suggestions {
          display: grid; grid-template-columns: 1fr 1fr;
          gap: 8px; margin-top: 12px; max-width: 500px; width: 100%;
        }
        .suggestion {
          background: var(--bg-surface);
          border: 1px solid var(--border);
          border-radius: var(--radius-md);
          padding: 10px 14px;
          font-family: var(--font-sans);
          font-size: 12px; color: var(--text-secondary);
          cursor: pointer; text-align: left; line-height: 1.4;
          transition: border-color var(--t-fast), color var(--t-fast), background var(--t-fast);
          animation: fadeUp 0.3s both;
        }
        .suggestion:hover {
          border-color: var(--accent);
          color: var(--text-primary);
          background: var(--accent-dim);
        }
      `}</style>
    </div>
  )
}

function SparkleIcon() {
  return (
    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
      <path d="M12 3l1.5 5.5L19 10l-5.5 1.5L12 17l-1.5-5.5L5 10l5.5-1.5L12 3z"/>
      <path d="M5 3l.75 2.75L8.5 7 5.75 7.75 5 10.5l-.75-2.75L1.5 7l2.75-.75L5 3z" opacity="0.5"/>
      <path d="M19 15l.75 2.75L22.5 19l-2.75.75L19 22.5l-.75-2.75L15.5 19l2.75-.75L19 15z" opacity="0.5"/>
    </svg>
  )
}