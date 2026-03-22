import { useState, useEffect, useRef } from 'react';

interface ModalProps {
  title: string;
  message?: string;
  defaultValue?: string;
  onClose: () => void;
  onSubmit: (value: string) => void;
  submitLabel: string;
  danger?: boolean;
}

export default function Modal({
  title,
  message,
  defaultValue = '',
  onClose,
  onSubmit,
  submitLabel,
  danger
}: ModalProps) {
  const [value, setValue] = useState(defaultValue);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    inputRef.current?.focus();
  }, []);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (message || value.trim()) {
      onSubmit(value.trim());
    }
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">{title}</div>
        <form onSubmit={handleSubmit}>
          <div className="modal-body">
            {message && <p style={{ marginBottom: 16 }}>{message}</p>}
            {!message && (
              <input
                ref={inputRef}
                type="text"
                className="modal-input"
                value={value}
                onChange={(e) => setValue(e.target.value)}
                placeholder="Enter name..."
              />
            )}
          </div>
          <div className="modal-footer">
            <button type="button" className="btn btn-secondary" onClick={onClose}>
              Cancel
            </button>
            <button 
              type="submit" 
              className={`btn ${danger ? 'btn-danger' : 'btn-primary'}`}
              disabled={!message && !value.trim()}
            >
              {submitLabel}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
