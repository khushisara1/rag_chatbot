import ReactMarkdown from 'react-markdown'
import remarkGfm from 'remark-gfm'
import clsx from 'clsx'

function SourcePill({ source, index }) {
  return (
    <span className="source-pill">
      <span className="source-pill__index">{index + 1}</span>
      <span className="source-pill__name">{source.filename}</span>
      <span className="source-pill__score">{(source.score * 100).toFixed(0)}%</span>
    </span>
  )
}

function ThinkingDots() {
  return (
    <span className="thinking">
      <span /><span /><span />
    </span>
  )
}

export default function Message({ message }) {
  const isUser = message.role === 'user'

  return (
    <div className={clsx('msg', isUser ? 'msg--user' : 'msg--assistant')}>
      <div className="msg__avatar">
        {isUser ? <UserIcon /> : <BotIcon />}
      </div>
      <div className="msg__body">
        {message.loading ? (
          <ThinkingDots />
        ) : (
          <>
            <div className={clsx('msg__content', !isUser && 'msg__content--md')}>
              {isUser ? (
                message.content
              ) : (
                <ReactMarkdown remarkPlugins={[remarkGfm]}>
                  {message.content}
                </ReactMarkdown>
              )}
            </div>
            {!isUser && message.sources?.length > 0 && (
              <div className="msg__sources">
                <span className="msg__sources-label">Sources</span>
                {message.sources.map((s, i) => (
                  <SourcePill key={i} source={s} index={i} />
                ))}
              </div>
            )}
          </>
        )}
      </div>

      <style>{`
        .msg {
          display: flex;
          gap: 12px;
          padding: 4px 0;
          animation: fadeUp 0.25s both;
        }
        .msg--user { flex-direction: row-reverse; }
        .msg__avatar {
          flex-shrink: 0;
          width: 30px; height: 30px;
          border-radius: 50%;
          display: flex; align-items: center; justify-content: center;
          margin-top: 2px;
        }
        .msg--user .msg__avatar {
          background: var(--accent-dim);
          color: var(--accent);
          border: 1px solid var(--accent-glow);
        }
        .msg--assistant .msg__avatar {
          background: var(--bg-elevated);
          color: var(--text-secondary);
          border: 1px solid var(--border);
        }
        .msg__body { max-width: 75%; display: flex; flex-direction: column; gap: 8px; }
        .msg--user .msg__body { align-items: flex-end; }

        .msg__content {
          font-size: 14px; line-height: 1.7;
          color: var(--text-primary);
        }
        .msg--user .msg__content {
          background: var(--bg-elevated);
          border: 1px solid var(--border-mid);
          padding: 10px 14px;
          border-radius: var(--radius-md) var(--radius-md) 4px var(--radius-md);
        }
        .msg--assistant .msg__content { padding: 4px 0; }

        /* Markdown styles */
        .msg__content--md p { margin-bottom: 8px; }
        .msg__content--md p:last-child { margin-bottom: 0; }
        .msg__content--md code {
          font-family: var(--font-mono);
          font-size: 12px;
          background: var(--bg-elevated);
          padding: 1px 5px;
          border-radius: 4px;
          color: var(--accent);
        }
        .msg__content--md pre {
          background: var(--bg-elevated);
          border: 1px solid var(--border);
          border-radius: var(--radius-sm);
          padding: 12px;
          overflow-x: auto;
          margin: 8px 0;
        }
        .msg__content--md pre code {
          background: none; padding: 0; color: var(--text-primary);
        }
        .msg__content--md ul, .msg__content--md ol {
          padding-left: 18px; margin: 6px 0;
        }
        .msg__content--md li { margin-bottom: 3px; }
        .msg__content--md strong { color: var(--text-primary); font-weight: 600; }
        .msg__content--md blockquote {
          border-left: 2px solid var(--accent);
          padding-left: 12px;
          color: var(--text-secondary);
          margin: 8px 0;
        }

        .msg__sources {
          display: flex; flex-wrap: wrap; gap: 6px; align-items: center;
        }
        .msg__sources-label {
          font-size: 10px; font-weight: 500;
          text-transform: uppercase; letter-spacing: 0.08em;
          color: var(--text-muted);
        }
        .source-pill {
          display: inline-flex; align-items: center; gap: 4px;
          background: var(--bg-elevated);
          border: 1px solid var(--border);
          border-radius: 20px;
          padding: 2px 8px 2px 4px;
          font-size: 11px;
        }
        .source-pill__index {
          width: 16px; height: 16px;
          background: var(--accent-dim);
          color: var(--accent);
          border-radius: 50%;
          display: flex; align-items: center; justify-content: center;
          font-size: 9px; font-weight: 600;
        }
        .source-pill__name {
          color: var(--text-secondary);
          max-width: 120px;
          white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
        }
        .source-pill__score {
          color: var(--text-muted); font-family: var(--font-mono); font-size: 10px;
        }

        .thinking {
          display: flex; gap: 4px; align-items: center; padding: 8px 0;
        }
        .thinking span {
          width: 6px; height: 6px; border-radius: 50%;
          background: var(--text-muted);
          animation: pulse 1.2s ease-in-out infinite;
        }
        .thinking span:nth-child(2) { animation-delay: 0.2s; }
        .thinking span:nth-child(3) { animation-delay: 0.4s; }
      `}</style>
    </div>
  )
}

function UserIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/>
      <circle cx="12" cy="7" r="4"/>
    </svg>
  )
}

function BotIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <rect x="3" y="11" width="18" height="10" rx="2"/>
      <circle cx="12" cy="5" r="2"/>
      <path d="M12 7v4"/>
      <line x1="8" y1="16" x2="8" y2="16"/>
      <line x1="16" y1="16" x2="16" y2="16"/>
    </svg>
  )
}