import { useState } from 'react';
import { Modal } from './Modal';
import { Input } from './Input';
import { Button } from './Button';

export function ConfirmDialog({ open, onClose, onConfirm, title, message, confirmText = 'Delete', requireType, loading }) {
  const [typed, setTyped] = useState('');

  const handleConfirm = () => {
    if (requireType && typed !== requireType) return;
    onConfirm();
    setTyped('');
  };

  return (
    <Modal open={open} onClose={onClose} title={title} size="sm">
      <p className="text-sm text-gray-600 dark:text-gray-400 mb-4">{message}</p>
      {requireType && (
        <div className="mb-4">
          <p className="text-xs text-gray-500 mb-1">Type <span className="font-mono font-bold text-red-600">{requireType}</span> to confirm:</p>
          <Input value={typed} onChange={e => setTyped(e.target.value)} placeholder={requireType} />
        </div>
      )}
      <div className="flex gap-3 justify-end">
        <Button variant="secondary" onClick={() => { onClose(); setTyped(''); }}>Cancel</Button>
        <Button variant="danger" onClick={handleConfirm} disabled={requireType ? typed !== requireType : false} loading={loading}>
          {confirmText}
        </Button>
      </div>
    </Modal>
  );
}
