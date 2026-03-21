import { useState, useRef, useEffect } from 'react'

export default function ChatInput({ onSend, disabled, placeholder }) {
  const [value, setValue] = useState('')
  const textareaRef = useRef(null)

  // Auto-resize textarea
  useEffect(() => {
    const el = textareaRef.current
    if (!el) return
    el.style.height = 'auto'
    el.style.height = Math.min(el.scrollHeight, 160) + 'px'
  }, [value])

  function handleKeyDown(e) {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      submit()
    }
  }

  function submit() {
    const q = value.trim()
    if (!q || disabled) return
    onSend(q)
    setValue('')
  }

  return (
    <div className="chat-input-wrapper">
      <div className="chat-input">
        <textarea
          ref={textareaRef}
          value={value}
          onChange={e => setValue(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder={placeholder || 'Ask anything about your documents…'}
          rows={1}
          disabled={disabled}
          className="chat-input__textarea"
        />
        <button
          onClick={submit}
          disabled={!value.trim() || disabled}
          className="chat-input__send"
          aria-label="Send"
        >
          <SendIcon />
        </button>
      </div>
      <p className="chat-input__hint">Enter to send · Shift+Enter for newline</p>

      <style>{`
        .chat-input-wrapper {
          padding: 12px 24px 16px;
          border-top: 1px solid var(--border);
          display: flex; flex-direction: column; gap: 6px;
        }
        .chat-input {
          display: flex; align-items: flex-end; gap: 8px;
          background: var(--bg-elevated);
          border: 1px solid var(--border-mid);
          border-radius: var(--radius-lg);
          padding: 10px 10px 10px 16px;
          transition: border-color var(--t-fast);
        }
        .chat-input:focus-within {
          border-color: var(--accent);
          box-shadow: 0 0 0 3px var(--accent-dim);
        }
        .chat-input__textarea {
          flex: 1; background: none; border: none; outline: none;
          font-family: var(--font-sans);
          font-size: 14px; line-height: 1.6;
          color: var(--text-primary);
          resize: none; overflow-y: auto;
          max-height: 160px;
        }
        .chat-input__textarea::placeholder { color: var(--text-muted); }
        .chat-input__textarea:disabled { opacity: 0.5; cursor: not-allowed; }

        .chat-input__send {
          flex-shrink: 0;
          width: 34px; height: 34px;
          background: var(--accent);
          border: none; border-radius: 8px;
          display: flex; align-items: center; justify-content: center;
          cursor: pointer; color: #0d0f12;
          transition: opacity var(--t-fast), transform var(--t-fast);
        }
        .chat-input__send:hover:not(:disabled) { opacity: 0.88; transform: scale(0.97); }
        .chat-input__send:disabled { opacity: 0.25; cursor: not-allowed; }

        .chat-input__hint {
          font-size: 11px; color: var(--text-muted);
          text-align: center;
        }
      `}</style>
    </div>
  )
}

function SendIcon() {
  return (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
      <line x1="22" y1="2" x2="11" y2="13"/>
      <polygon points="22,2 15,22 11,13 2,9"/>
    </svg>
  )
}