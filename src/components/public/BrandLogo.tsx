import React from 'react';
import { Link } from 'react-router-dom';
import HesaflowMark from '../brand/HesaflowMark';

/** Logo and name, linked to the landing page. */
const BrandLogo: React.FC = () => (
  <Link to="/" className="group flex items-center gap-2.5">
    <HesaflowMark className="h-8 w-8 text-slate-900 transition-transform duration-300 group-hover:-rotate-6 dark:text-white" />
    <span className="text-lg font-bold tracking-tight text-slate-900 dark:text-white">Hesaflow</span>
  </Link>
);

export default BrandLogo;
