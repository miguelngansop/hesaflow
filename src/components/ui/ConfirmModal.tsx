import React from 'react';
import { Trash2 } from 'lucide-react';
import Modal from './Modal';

interface ConfirmModalProps {
  title: string;
  /** What will be lost. */
  children: React.ReactNode;
  confirmLabel?: string;
  busy?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

/** Confirmation of an action that cannot be undone. */
const ConfirmModal: React.FC<ConfirmModalProps> = ({
  title,
  children,
  confirmLabel = 'Supprimer',
  busy = false,
  onConfirm,
  onCancel,
}) => (
  <Modal onClose={busy ? () => {} : onCancel} labelledBy="confirm-title">
    <div className="flex items-center gap-4 mb-4">
      <span className="flex h-11 w-11 flex-shrink-0 items-center justify-center rounded-xl bg-red-100 dark:bg-red-900/40">
        <Trash2 className="h-5 w-5 text-red-600 dark:text-red-400" />
      </span>
      <div>
        <h3 id="confirm-title" className="text-lg font-semibold text-slate-900 dark:text-gray-100">{title}</h3>
        <p className="text-sm text-slate-500 dark:text-gray-400">Cette action est irréversible.</p>
      </div>
    </div>
    <div className="mb-6 text-sm text-slate-700 dark:text-gray-200">{children}</div>
    <div className="flex justify-end gap-3">
      <button
        onClick={onCancel}
        disabled={busy}
        className="px-4 py-2 text-sm font-medium text-slate-700 dark:text-gray-200 border border-slate-300 dark:border-slate-600 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors disabled:opacity-50"
      >
        Annuler
      </button>
      <button
        onClick={onConfirm}
        disabled={busy}
        className="px-4 py-2 text-sm font-medium text-white bg-red-600 rounded-lg hover:bg-red-700 transition-colors disabled:opacity-50"
      >
        {busy ? 'Suppression…' : confirmLabel}
      </button>
    </div>
  </Modal>
);

export default ConfirmModal;
