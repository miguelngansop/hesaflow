import React, { useEffect } from 'react';
import { CheckCircle, Info, X, XCircle } from 'lucide-react';

export type SnackbarType = 'success' | 'error' | 'info';

const DURATION_MS = 5000;

const STYLES = {
  success: {
    icon: CheckCircle,
    box: 'bg-green-50 border-green-200 text-green-800 dark:bg-green-950 dark:border-green-800 dark:text-green-300',
    accent: 'text-green-600 dark:text-green-400',
  },
  error: {
    icon: XCircle,
    box: 'bg-red-50 border-red-200 text-red-800 dark:bg-red-950 dark:border-red-800 dark:text-red-300',
    accent: 'text-red-600 dark:text-red-400',
  },
  info: {
    icon: Info,
    box: 'bg-blue-50 border-blue-200 text-blue-800 dark:bg-blue-950 dark:border-blue-800 dark:text-blue-300',
    accent: 'text-blue-600 dark:text-blue-400',
  },
} as const;

interface SnackbarProps {
  type: SnackbarType;
  message: string;
  onClose: () => void;
}

const Snackbar: React.FC<SnackbarProps> = ({ type, message, onClose }) => {
  useEffect(() => {
    const timer = setTimeout(onClose, DURATION_MS);
    return () => clearTimeout(timer);
  }, [onClose]);

  const { icon: Icon, box, accent } = STYLES[type];

  return (
    <div
      role={type === 'error' ? 'alert' : 'status'}
      className={`fixed top-4 right-4 z-[70] flex w-[calc(100%-2rem)] max-w-sm items-start gap-3 rounded-xl border p-4 shadow-lg ${box}`}
    >
      <Icon className={`mt-0.5 h-4 w-4 flex-shrink-0 ${accent}`} />
      <p className="min-w-0 flex-1 text-sm font-medium">{message}</p>
      <button onClick={onClose} aria-label="Fermer" className={`transition-opacity hover:opacity-75 ${accent}`}>
        <X className="h-4 w-4" />
      </button>
    </div>
  );
};

export default Snackbar;
