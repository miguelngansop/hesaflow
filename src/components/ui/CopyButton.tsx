import React, { useEffect, useState } from 'react';
import { Check, Copy } from 'lucide-react';

const FEEDBACK_MS = 1500;

const CopyButton: React.FC<{ text: string; label?: string }> = ({ text, label = 'Copier' }) => {
  const [isCopied, setIsCopied] = useState(false);

  useEffect(() => {
    if (!isCopied) return;
    const timer = setTimeout(() => setIsCopied(false), FEEDBACK_MS);
    return () => clearTimeout(timer);
  }, [isCopied]);

  const Icon = isCopied ? Check : Copy;
  return (
    <button
      type="button"
      onClick={() => navigator.clipboard.writeText(text).then(() => setIsCopied(true), () => setIsCopied(false))}
      className="flex flex-shrink-0 items-center gap-1 rounded-md px-2 py-1 text-xs font-medium text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-800 dark:text-gray-400 dark:hover:bg-slate-700 dark:hover:text-gray-100"
    >
      <Icon className={`h-3.5 w-3.5 ${isCopied ? 'text-emerald-500' : ''}`} />
      {isCopied ? 'Copié' : label}
    </button>
  );
};

export default CopyButton;
