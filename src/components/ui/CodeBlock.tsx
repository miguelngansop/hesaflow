import React from 'react';
import CopyButton from './CopyButton';

const CodeBlock: React.FC<{ title: string; code: string }> = ({ title, code }) => (
  <div className="overflow-hidden rounded-xl border border-slate-200 dark:border-slate-700">
    <div className="flex items-center justify-between border-b border-slate-200 bg-slate-50 px-3 py-2 dark:border-slate-700 dark:bg-slate-800">
      <span className="text-xs font-medium text-slate-600 dark:text-gray-300">{title}</span>
      <CopyButton text={code} />
    </div>
    <pre className="overflow-auto p-3 font-mono text-xs leading-relaxed text-slate-700 dark:text-gray-200">{code}</pre>
  </div>
);

export default CodeBlock;
