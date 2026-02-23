import React from 'react';

function DialogModal({ config }) {
  if (!config) return null;

  const { type, title, message, onConfirm, onCancel, confirmText = "OK", cancelText = "Cancel" } = config;

  return (
    <div className="modal-overlay" style={{
      position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, 
      backgroundColor: 'rgba(0,0,0,0.5)', zIndex: 1100,
      display: 'flex', alignItems: 'center', justifyContent: 'center'
    }}>
      <div className="glass-panel" style={{ width: '400px', maxWidth: '90vw', padding: '1.5rem', display: 'flex', flexDirection: 'column', gap: '1rem' }}>
        <h3 style={{ marginTop: 0, marginBottom: '0.5rem' }}>{title}</h3>
        <p style={{ margin: 0, fontSize: '0.95rem', color: 'var(--color-text-dim)' }}>{message}</p>
        
        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.5rem', marginTop: '1rem' }}>
          {type === 'confirm' && (
            <button className="btn btn-secondary" onClick={onCancel}>
              {cancelText}
            </button>
          )}
          <button className="btn btn-primary" onClick={onConfirm}>
            {confirmText}
          </button>
        </div>
      </div>
    </div>
  );
}

export default DialogModal;
