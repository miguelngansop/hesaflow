import React, { useState } from 'react';
import { Outlet } from 'react-router-dom';
import { Menu } from 'lucide-react';
import { DEMO_MODE } from '../config/demo';
import ActivitiesWidget from './ActivitiesWidget';
import DemoBanner from './DemoBanner';
import Navigation from './Navigation';

/** Frame of the signed-in app: side menu, current screen, extraction tracker. */
const Layout: React.FC = () => {
  const [isMenuOpen, setIsMenuOpen] = useState(false);

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-slate-950">
      {!isMenuOpen && (
        <button
          onClick={() => setIsMenuOpen(true)}
          aria-label="Ouvrir le menu"
          className="md:hidden fixed top-2 left-2 z-[60] w-8 h-8 bg-gray-900 text-white rounded-md flex items-center justify-center hover:bg-gray-800 dark:bg-slate-700 dark:hover:bg-slate-600 transition-colors shadow-md"
        >
          <Menu className="w-4 h-4" />
        </button>
      )}

      <div className="flex relative">
        <Navigation isOpen={isMenuOpen} onToggle={() => setIsMenuOpen(open => !open)} />
        <main className="flex-1 min-w-0 min-h-screen">
          <Outlet />
        </main>
      </div>

      <ActivitiesWidget />
      {DEMO_MODE && <DemoBanner />}
    </div>
  );
};

export default Layout;
