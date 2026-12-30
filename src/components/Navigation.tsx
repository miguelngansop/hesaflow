import React from 'react';
import { useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import {
  Activity,
  FileText,
  History,
  Menu,
  User,
  Workflow,
  X,
  type LucideIcon,
} from 'lucide-react';
import { useActivities } from '../contexts/ActivitiesContext';
import { ACCOUNT_TABS, toAccountTab } from './account/accountTabs';
import HesaflowMark from './brand/HesaflowMark';
import ThemeToggle from './ThemeToggle';
import UserMenu from './UserMenu';

const SECTIONS: Array<{ path: string; label: string; icon: LucideIcon }> = [
  { path: '/instances', label: 'Instances', icon: Workflow },
  { path: '/templates', label: 'Modèles', icon: FileText },
  { path: '/background-jobs', label: 'Traitements', icon: History },
  { path: '/account', label: 'Mon compte', icon: User },
];

interface NavigationProps {
  isOpen: boolean;
  onToggle: () => void;
}

interface NavButtonProps {
  icon: LucideIcon;
  label: string;
  active: boolean;
  /** Icon only: the label moves to a tooltip. */
  collapsed: boolean;
  badge?: number;
  onClick: () => void;
}

const NavButton: React.FC<NavButtonProps> = ({ icon: Icon, label, active, collapsed, badge = 0, onClick }) => (
  <button
    onClick={onClick}
    title={collapsed ? label : undefined}
    aria-label={collapsed ? label : undefined}
    aria-current={active ? 'page' : undefined}
    className={`relative w-full flex items-center rounded-lg transition-colors duration-200 ${
      collapsed ? 'p-2 justify-center' : 'px-3 py-2'
    } ${active ? 'bg-blue-600 text-white shadow-md shadow-blue-500/20' : 'text-slate-300 hover:text-white hover:bg-slate-700/50'}`}
  >
    <Icon className={`flex-shrink-0 ${collapsed ? 'w-5 h-5' : 'w-4 h-4 mr-2'}`} />
    {!collapsed && <span className="text-sm font-medium">{label}</span>}
    {badge > 0 && (
      <span
        className={`min-w-5 h-5 px-1 bg-red-500 text-white text-xs rounded-full flex items-center justify-center ${
          collapsed ? 'absolute -top-1 -right-1' : 'ml-auto'
        }`}
      >
        {badge > 99 ? '99+' : badge}
      </span>
    )}
  </button>
);

const Navigation: React.FC<NavigationProps> = ({ isOpen, onToggle }) => {
  const { pathname } = useLocation();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { processingCount, isWidgetOpen, toggleWidget } = useActivities();

  const goTo = (path: string) => {
    navigate(path);
    if (window.innerWidth < 768) onToggle();
  };

  const accountTab = toAccountTab(searchParams.get('tab'));

  return (
    <>
      {isOpen && <div className="md:hidden fixed inset-0 bg-black/60 z-40" onClick={onToggle} />}

      <aside
        className={`fixed md:sticky top-0 inset-y-0 left-0 z-50 h-screen overflow-hidden border-r border-slate-700/50 shadow-2xl bg-gradient-to-b from-slate-900 via-slate-800 to-slate-900 transition-all duration-300 ease-in-out ${
          isOpen ? 'w-64 translate-x-0' : 'w-0 md:w-16 -translate-x-full md:translate-x-0'
        }`}
      >
        <div className="flex h-full flex-col">
          <div className="flex h-14 items-center justify-between px-3 border-b border-slate-700/50 bg-slate-800/30">
            {isOpen && (
              <div className="flex items-center space-x-2">
                <HesaflowMark className="w-7 h-7 text-white flex-shrink-0" />
                <div className="flex flex-col">
                  <span className="text-sm font-semibold text-white tracking-tight">Hesaflow</span>
                  <span className="text-xs text-slate-400">Intelligence documentaire</span>
                </div>
              </div>
            )}
            <button
              onClick={onToggle}
              aria-label={isOpen ? 'Fermer le menu' : 'Ouvrir le menu'}
              className="w-8 h-8 text-slate-300 hover:text-white hover:bg-slate-700/50 transition-colors rounded-md flex items-center justify-center"
            >
              {isOpen ? <X className="w-4 h-4" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>

          <nav className="flex-1 px-2 py-4 space-y-1">
            {SECTIONS.map(({ path, label, icon }) => (
              <NavButton
                key={path}
                icon={icon}
                label={label}
                active={pathname.startsWith(path)}
                collapsed={!isOpen}
                onClick={() => goTo(path)}
              />
            ))}

            {isOpen && pathname.startsWith('/account') && (
              <div className="ml-4 space-y-1 border-l border-slate-600/50 pl-2">
                {ACCOUNT_TABS.map(({ id, label, icon: Icon }) => (
                  <button
                    key={id}
                    onClick={() => goTo(`/account?tab=${id}`)}
                    className={`w-full flex items-center rounded-md transition-colors px-3 py-1.5 text-xs font-medium ${
                      accountTab === id
                        ? 'bg-blue-500/20 text-blue-300'
                        : 'text-slate-400 hover:text-white hover:bg-slate-700/30'
                    }`}
                  >
                    <Icon className="w-3 h-3 mr-2 flex-shrink-0" />
                    {label}
                  </button>
                ))}
              </div>
            )}
          </nav>

          <div className="px-2 py-2 border-t border-slate-700/50">
            <NavButton
              icon={Activity}
              label="Extractions en cours"
              active={isWidgetOpen}
              collapsed={!isOpen}
              badge={processingCount}
              onClick={toggleWidget}
            />
          </div>

          <div className="px-2 py-3 border-t border-slate-700/50 bg-slate-800/20 flex flex-col items-center gap-2">
            <ThemeToggle collapsed={!isOpen} />
            <UserMenu isOpen={isOpen} />
          </div>
        </div>
      </aside>
    </>
  );
};

export default Navigation;
