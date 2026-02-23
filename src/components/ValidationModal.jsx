import React from 'react';
import { X, CheckCircle, XCircle } from 'lucide-react';
import './ValidationModal.css';

const ValidationModal = ({ isOpen, onClose, results }) => {
  if (!isOpen) return null;

  return (
    <div className="modal-overlay">
      <div className="validation-modal glass-panel">
        <div className="modal-header">
          <h2>NYT Guidelines Check</h2>
          <button className="close-btn" onClick={onClose} aria-label="Close Validation Modal">
            <X size={24} />
          </button>
        </div>
        <div className="modal-body">
          <ul className="validation-list">
            {results.map((result, idx) => (
              <li key={idx} className={`validation-item ${result.passed ? 'passed' : 'failed'}`}>
                <div className="validation-icon">
                  {result.passed ? (
                    <CheckCircle size={24} className="icon-pass" />
                  ) : (
                    <XCircle size={24} className="icon-fail" />
                  )}
                </div>
                <div className="validation-content">
                  <h4>{result.name}</h4>
                  <p>{result.message}</p>
                </div>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
};

export default ValidationModal;
