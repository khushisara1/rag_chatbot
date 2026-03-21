import { useEffect } from 'react'
import { useApp } from '../store/AppContext'

export default function ErrorToast() {
  const { state, dispatch } = useApp()
  const { error } = state

  useEffect(() => {
    if (!error) return
    const t = setTimeout(() => dispatch({ type: 'CLEAR_ERROR' }), 5000)
    return () => clearTimeout(t)
  }, [error])

  if (!error) return null

  return (
    <div className="toast" role="alert">
      <span className="toast__icon">!</span>
      <span className="toast__msg">{error}</span>
      <button className="toast__close" onClick={() => dispatch({ type: 'CLEAR_ERROR' })}>×</button>

      <style>{`
        .toast {
          position: fixed; bottom: 24px; right: 24px;
          background: var(--bg-elevated);
          border: 1px solid var(--danger);
          color: var(--danger);
          border-radius: var(--radius-md);
          padding: 12px 14px;
          display: flex; align-items: center; gap: 8px;
          font-size: 13px; max-width: 340px;
          animation: fadeUp 0.25s both;
          z-index: 100;
          box-shadow: 0 8px 24px rgba(0,0,0,0.4);
        }
        .toast__icon {
          width: 20px; height: 20px; border-radius: 50%;
          border: 1.5px solid var(--danger);
          display: flex; align-items: center; justify-content: center;
          font-size: 11px; font-weight: 700; flex-shrink: 0;
        }
        .toast__msg { flex: 1; line-height: 1.4; }
        .toast__close {
          background: none; border: none; color: var(--danger);
          cursor: pointer; font-size: 18px; line-height: 1;
          padding: 0 2px; opacity: 0.7;
        }
        .toast__close:hover { opacity: 1; }
      `}</style>
    </div>
  )
}