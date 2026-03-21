import { useEffect, useRef } from 'react'
import { useApp } from '../store/AppContext'
import { sendMessage } from '../services/api'
import Message from '../components/Message'
import ChatInput from '../components/ChatInput'
import EmptyState from '../components/EmptyState'

export default function ChatPage() {
  const { state, dispatch } = useApp()
  const { messages, activeDocumentId, sessionId, documents } = state
  const bottomRef = useRef(null)
  const isWaiting = messages.some(m => m.loading)

  // Auto-scroll to bottom on new messages
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages])

  async function handleSend(question) {
    if (isWaiting) return

    dispatch({ type: 'ADD_USER_MSG', payload: question })

    const placeholderId = crypto.randomUUID()
    dispatch({ type: 'ADD_ASSISTANT_PLACEHOLDER', payload: placeholderId })

    try {
      const result = await sendMessage({
        question,
        documentId: activeDocumentId,
        sessionId,
      })
      dispatch({
        type: 'RESOLVE_ASSISTANT_MSG',
        payload: {
          id: placeholderId,
          content: result.answer,
          sources: result.sources,
        },
      })
    } catch (err) {
      dispatch({
        type: 'RESOLVE_ASSISTANT_MSG',
        payload: {
          id: placeholderId,
          content: `Sorry, something went wrong: ${err.message}`,
          sources: [],
        },
      })
    }
  }

  const activeDoc = documents.find(d => d.id === activeDocumentId)

  return (
    <div className="chat-page">
      {/* Top bar */}
      <header className="chat-header">
        <div className="chat-header__left">
          <span className="chat-header__title">
            {activeDoc ? activeDoc.filename : 'All documents'}
          </span>
          {activeDoc && (
            <span className="chat-header__meta">
              {activeDoc.chunk_count} chunks indexed
            </span>
          )}
        </div>
        <div className="chat-header__right">
          <span className="status-dot" />
          <span className="chat-header__status">Ready</span>
        </div>
      </header>

      {/* Messages or empty state */}
      <div className="chat-messages">
        {messages.length === 0 ? (
          <EmptyState onSuggestion={handleSend} />
        ) : (
          <div className="chat-messages__inner">
            {messages.map(msg => (
              <Message key={msg.id} message={msg} />
            ))}
            <div ref={bottomRef} />
          </div>
        )}
      </div>

      {/* Input */}
      <ChatInput
        onSend={handleSend}
        disabled={isWaiting || documents.length === 0}
        placeholder={
          documents.length === 0
            ? 'Upload a PDF first…'
            : activeDoc
              ? `Ask about "${activeDoc.filename}"…`
              : 'Ask anything across all your documents…'
        }
      />

      <style>{`
        .chat-page {
          flex: 1; display: flex; flex-direction: column;
          overflow: hidden; min-width: 0;
        }
        .chat-header {
          display: flex; align-items: center; justify-content: space-between;
          padding: 14px 24px;
          border-bottom: 1px solid var(--border);
          flex-shrink: 0;
        }
        .chat-header__left { display: flex; align-items: baseline; gap: 10px; }
        .chat-header__title {
          font-size: 14px; font-weight: 500; color: var(--text-primary);
          max-width: 400px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
        }
        .chat-header__meta {
          font-size: 11px; color: var(--text-muted);
          font-family: var(--font-mono);
        }
        .chat-header__right { display: flex; align-items: center; gap: 6px; }
        .status-dot {
          width: 6px; height: 6px; border-radius: 50%;
          background: var(--success);
          box-shadow: 0 0 6px var(--success);
        }
        .chat-header__status { font-size: 12px; color: var(--text-muted); }

        .chat-messages {
          flex: 1; overflow-y: auto; display: flex; flex-direction: column;
        }
        .chat-messages__inner {
          display: flex; flex-direction: column;
          gap: 20px; padding: 24px;
          max-width: 780px; width: 100%; margin: 0 auto;
        }
      `}</style>
    </div>
  )
}