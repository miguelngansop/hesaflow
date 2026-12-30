import React from 'react';
import { Check } from 'lucide-react';
import type { Block } from '../../data/blogPosts';
import { pick } from '../../data/localized';

/** One block of a post: paragraph, title, list, quote or table. */
const BlockView: React.FC<{ block: Block; language: string }> = ({ block, language }) => {
  switch (block.type) {
    case 'h2':
      return (
        <h2 className="mb-4 mt-10 text-xl font-bold tracking-tight text-slate-900 dark:text-white sm:text-2xl">
          {pick(block.text, language)}
        </h2>
      );
    case 'p':
      return (
        <p className="mb-5 text-[17px] leading-relaxed text-slate-600 dark:text-slate-300">
          {pick(block.text, language)}
        </p>
      );
    case 'list':
      return (
        <ul className="mb-6 space-y-2.5 text-[17px] text-slate-600 dark:text-slate-300">
          {pick(block.items, language).map(item => (
            <li key={item} className="flex items-start gap-2.5">
              <Check className="mt-0.5 h-5 w-5 flex-shrink-0 text-blue-600 dark:text-blue-400" />
              {item}
            </li>
          ))}
        </ul>
      );
    case 'quote':
      return (
        <blockquote className="my-8 border-l-2 border-blue-500 pl-5 dark:border-blue-400">
          <p className="text-lg italic text-slate-700 dark:text-slate-200">{pick(block.text, language)}</p>
          {block.author && (
            <footer className="mt-2 text-sm font-medium text-slate-500 dark:text-slate-400">{block.author}</footer>
          )}
        </blockquote>
      );
    case 'table':
      return (
        <div className="my-8 overflow-x-auto rounded-2xl border border-slate-200 dark:border-slate-800">
          <table className="w-full min-w-[560px] text-left text-sm text-slate-600 dark:text-slate-300">
            <thead className="border-b border-slate-200 bg-slate-50 text-slate-900 dark:border-slate-800 dark:bg-slate-900/60 dark:text-white">
              <tr>
                {pick(block.headers, language).map(header => (
                  <th key={header} className="px-4 py-3.5 font-semibold">
                    {header}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800/70">
              {block.rows.map(row => {
                const [criterion, ...cells] = pick(row, language);
                return (
                  <tr key={criterion} className="align-top">
                    <th scope="row" className="px-4 py-3.5 font-medium text-slate-900 dark:text-white">
                      {criterion}
                    </th>
                    {cells.map(cell => (
                      <td key={cell} className="px-4 py-3.5">
                        {cell}
                      </td>
                    ))}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      );
  }
};

export default BlockView;
