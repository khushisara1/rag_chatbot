import { useEffect, useRef, useState } from 'react'
import { useDropzone } from 'react-dropzone'
import { useApp } from '../store/AppContext'
import { uploadPdf, listDocuments } from '../services/api'
import clsx from 'clsx'

function formatBytes(bytes) {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
}

function formatDate(iso) {
  return new Date(iso).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
}

function DocItem({ doc, active, onClick }) {
  return (
    <button
      onClick={onClick}
      className={clsx('doc-item', active && 'doc-item--active')}
    >
      <span className="doc-item__icon">
        <PdfIcon />
      </span>
      <span className="doc-item__info">
        <span className="doc-item__name">{doc.filename}</span>
        <span className="doc-item__meta">
          {doc.chunk_count} chunks · {formatDate(doc.created_at)}
        </span>
      </span>
      {active && <span className="doc-item__dot" />}
    </button>
  )
}

export default function Sidebar() {
  const { state, dispatch } = useApp()
  const { documents, activeDocumentId, uploading, uploadProgress, loadingDocs } = state

  // Load documents on mount
  useEffect(() => {
    dispatch({ type: 'LOADING_DOCS' })
    listDocuments()
      .then(data => dispatch({ type: 'SET_DOCUMENTS', payload: data.documents }))
      .catch(() => dispatch({ type: 'SET_DOCUMENTS', payload: [] }))
  }, [])

  const onDrop = async ([file]) => {
    if (!file) return
    dispatch({ type: 'UPLOADING' })
    try {
      const result = await uploadPdf(file, (pct) => {
        dispatch({ type: 'UPLOAD_PROGRESS', payload: pct })
      })
      dispatch({ type: 'ADD_DOCUMENT', payload: {
        id: result.document_id,
        filename: result.filename,
        chunk_count: result.chunk_count,
        status: result.status,
        created_at: new Date().toISOString(),
      }})
      dispatch({ type: 'UPLOAD_DONE' })
      dispatch({ type: 'SET_ACTIVE_DOC', payload: result.document_id })
    } catch (err) {
      dispatch({ type: 'SET_ERROR', payload: err.message })
      dispatch({ type: 'UPLOAD_DONE' })
    }
  }

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: { 'application/pdf': ['.pdf'] },
    maxFiles: 1,
    disabled: uploading,
  })

  return (
    <aside className="sidebar">
      {/* Header */}
      <div className="sidebar__header">
        <span className="sidebar__logo serif">DocMind</span>
        <span className="sidebar__badge">RAG</span>
      </div>

      {/* Drop zone */}
      <div
        {...getRootProps()}
        className={clsx('dropzone', isDragActive && 'dropzone--active', uploading && 'dropzone--uploading')}
      >
        <input {...getInputProps()} />
        {uploading ? (
          <div className="dropzone__progress">
            <div className="dropzone__bar">
              <div className="dropzone__fill" style={{ width: `${uploadProgress}%` }} />
            </div>
            <span className="dropzone__label">Processing… {uploadProgress}%</span>
          </div>
        ) : (
          <>
            <UploadIcon />
            <span className="dropzone__text">
              {isDragActive ? 'Drop PDF here' : 'Upload PDF'}
            </span>
            <span className="dropzone__hint">drag & drop or click</span>
          </>
        )}
      </div>

      {/* All docs button */}
      <button
        className={clsx('all-docs-btn', !activeDocumentId && 'all-docs-btn--active')}
        onClick={() => dispatch({ type: 'SET_ACTIVE_DOC', payload: null })}
      >
        <GridIcon />
        All documents
      </button>

      {/* Document list */}
      <div className="sidebar__docs">
        <span className="sidebar__section-label">
          {loadingDocs ? 'Loading…' : `${documents.length} document${documents.length !== 1 ? 's' : ''}`}
        </span>
        {documents.map(doc => (
          <DocItem
            key={doc.id}
            doc={doc}
            active={activeDocumentId === doc.id}
            onClick={() => dispatch({ type: 'SET_ACTIVE_DOC', payload: doc.id })}
          />
        ))}
        {!loadingDocs && documents.length === 0 && (
          <p className="sidebar__empty">Upload a PDF to get started</p>
        )}
      </div>

      {/* Footer */}
      <div className="sidebar__footer">
        <span className="sidebar__footer-text">
          Powered by OpenAI + Pinecone
        </span>
      </div>

      <style>{`
        .sidebar {
          width: var(--sidebar-width);
          min-width: var(--sidebar-width);
          background: var(--bg-surface);
          border-right: 1px solid var(--border);
          display: flex;
          flex-direction: column;
          padding: 20px 12px;
          gap: 8px;
          overflow: hidden;
        }
        .sidebar__header {
          display: flex;
          align-items: center;
          justify-content: space-between;
          padding: 4px 8px 12px;
        }
        .sidebar__logo {
          font-size: 22px;
          color: var(--text-primary);
          letter-spacing: -0.5px;
        }
        .sidebar__badge {
          font-family: var(--font-mono);
          font-size: 10px;
          background: var(--accent-dim);
          color: var(--accent);
          padding: 2px 6px;
          border-radius: 4px;
          letter-spacing: 1px;
        }
        .dropzone {
          border: 1.5px dashed var(--border-mid);
          border-radius: var(--radius-md);
          padding: 16px 12px;
          display: flex;
          flex-direction: column;
          align-items: center;
          gap: 4px;
          cursor: pointer;
          transition: border-color var(--t-fast), background var(--t-fast);
          background: transparent;
        }
        .dropzone:hover, .dropzone--active {
          border-color: var(--accent);
          background: var(--accent-dim);
        }
        .dropzone--uploading { cursor: not-allowed; opacity: 0.7; }
        .dropzone__text {
          font-size: 13px;
          font-weight: 500;
          color: var(--text-primary);
        }
        .dropzone__hint {
          font-size: 11px;
          color: var(--text-muted);
        }
        .dropzone__progress { width: 100%; display: flex; flex-direction: column; gap: 6px; align-items: center; }
        .dropzone__bar {
          width: 100%; height: 3px;
          background: var(--border-mid);
          border-radius: 2px; overflow: hidden;
        }
        .dropzone__fill {
          height: 100%;
          background: var(--accent);
          border-radius: 2px;
          transition: width 0.2s;
        }
        .dropzone__label { font-size: 12px; color: var(--text-secondary); }

        .all-docs-btn {
          display: flex; align-items: center; gap: 8px;
          width: 100%; padding: 8px 10px;
          background: transparent; border: none; cursor: pointer;
          border-radius: var(--radius-sm);
          font-family: var(--font-sans);
          font-size: 13px; font-weight: 500;
          color: var(--text-secondary);
          transition: background var(--t-fast), color var(--t-fast);
        }
        .all-docs-btn:hover { background: var(--bg-hover); color: var(--text-primary); }
        .all-docs-btn--active { background: var(--bg-hover); color: var(--text-primary); }

        .sidebar__docs {
          flex: 1; overflow-y: auto; display: flex; flex-direction: column; gap: 2px;
        }
        .sidebar__section-label {
          font-size: 11px; font-weight: 500; letter-spacing: 0.08em;
          text-transform: uppercase; color: var(--text-muted);
          padding: 4px 10px 6px;
        }
        .sidebar__empty {
          font-size: 12px; color: var(--text-muted);
          padding: 8px 10px; line-height: 1.5;
        }
        .doc-item {
          display: flex; align-items: center; gap: 8px;
          width: 100%; padding: 8px 10px;
          background: transparent; border: none; cursor: pointer;
          border-radius: var(--radius-sm); text-align: left;
          transition: background var(--t-fast);
          position: relative;
        }
        .doc-item:hover { background: var(--bg-hover); }
        .doc-item--active { background: var(--bg-hover); }
        .doc-item__icon {
          flex-shrink: 0; width: 28px; height: 28px;
          background: var(--bg-elevated); border-radius: var(--radius-sm);
          display: flex; align-items: center; justify-content: center;
          color: var(--accent);
        }
        .doc-item__info {
          flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 1px;
        }
        .doc-item__name {
          font-size: 12px; font-weight: 500; color: var(--text-primary);
          white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
        }
        .doc-item__meta { font-size: 10px; color: var(--text-muted); }
        .doc-item__dot {
          width: 6px; height: 6px; border-radius: 50%;
          background: var(--accent); flex-shrink: 0;
        }
        .sidebar__footer {
          padding: 8px 10px 0;
          border-top: 1px solid var(--border);
        }
        .sidebar__footer-text {
          font-size: 10px; color: var(--text-muted);
        }
      `}</style>
    </aside>
  )
}

function PdfIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/>
      <polyline points="14,2 14,8 20,8"/>
      <line x1="16" y1="13" x2="8" y2="13"/>
      <line x1="16" y1="17" x2="8" y2="17"/>
      <polyline points="10,9 9,9 8,9"/>
    </svg>
  )
}

function UploadIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" style={{color:'var(--accent)'}}>
      <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/>
      <polyline points="17,8 12,3 7,8"/>
      <line x1="12" y1="3" x2="12" y2="15"/>
    </svg>
  )
}

function GridIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <rect x="3" y="3" width="7" height="7"/><rect x="14" y="3" width="7" height="7"/>
      <rect x="14" y="14" width="7" height="7"/><rect x="3" y="14" width="7" height="7"/>
    </svg>
  )
}