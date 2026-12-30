import React, { createContext, useCallback, useContext, useMemo, useState } from 'react';
import Snackbar, { type SnackbarType } from '../components/ui/Snackbar';

interface Message {
  id: number;
  type: SnackbarType;
  text: string;
}

interface SnackbarContextValue {
  showSuccess: (text: string) => void;
  showError: (text: string) => void;
  showInfo: (text: string) => void;
}

const SnackbarContext = createContext<SnackbarContextValue | null>(null);

/** Short messages shown on top of any screen. A new message replaces the previous one. */
export const SnackbarProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [message, setMessage] = useState<Message | null>(null);

  const show = useCallback((type: SnackbarType, text: string) => {
    setMessage(previous => ({ id: (previous?.id ?? 0) + 1, type, text }));
  }, []);

  const value = useMemo<SnackbarContextValue>(
    () => ({
      showSuccess: text => show('success', text),
      showError: text => show('error', text),
      showInfo: text => show('info', text),
    }),
    [show],
  );

  const close = useCallback(() => setMessage(null), []);

  return (
    <SnackbarContext.Provider value={value}>
      {children}
      {message && <Snackbar key={message.id} type={message.type} message={message.text} onClose={close} />}
    </SnackbarContext.Provider>
  );
};

// eslint-disable-next-line react-refresh/only-export-components -- a context and its hook belong together
export function useSnackbar(): SnackbarContextValue {
  const context = useContext(SnackbarContext);
  if (!context) throw new Error('useSnackbar must be used inside <SnackbarProvider>');
  return context;
}
