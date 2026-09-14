import React, { useEffect } from 'react';
import { AlertCircle, X } from 'lucide-react';
import './RegistrationClosedModal.css';

const RegistrationClosedModal = ({ isOpen, onClose }) => {
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };

    if (isOpen) {
      document.body.style.overflow = 'hidden';
      window.addEventListener('keydown', handleKeyDown);
    } else {
      document.body.style.overflow = '';
    }

    return () => {
      document.body.style.overflow = '';
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div className="reg-modal-backdrop" onClick={onClose} role="dialog" aria-modal="true">
      <div className="reg-modal-content" onClick={(e) => e.stopPropagation()}>
        <button className="reg-modal-close-btn" onClick={onClose} aria-label="Close modal">
          <X size={20} />
        </button>

        <div className="reg-modal-icon-badge">
          <AlertCircle size={36} />
        </div>

        <h3 className="reg-modal-title">Registrations Closed</h3>

        <p className="reg-modal-message">
          Registrations are closed for this year
        </p>

        <div className="reg-modal-actions">
          <button type="button" className="reg-modal-ok-btn" onClick={onClose}>
            Close
          </button>
        </div>
      </div>
    </div>
  );
};

export default RegistrationClosedModal;
