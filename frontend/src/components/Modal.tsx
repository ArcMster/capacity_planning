import React from 'react';
import '../styles.css';

interface ModalProps {
  title: string;
  onClose: () => void;
  children: React.ReactNode;
  size?: 'md' | 'lg';
}

function Modal({ title, onClose, children, size = 'md' }: ModalProps) {
  const maxWidth = size === 'lg' ? 720 : 580;
  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-box" style={{ maxWidth }} onClick={e => e.stopPropagation()}>
        <div className="modal-header">
          <h3 className="modal-title">
            <span className="modal-header-accent" />
            {title}
          </h3>
          <button className="modal-close" onClick={onClose} title="Close">×</button>
        </div>
        <div className="modal-body">{children}</div>
      </div>
    </div>
  );
}

export default Modal;
