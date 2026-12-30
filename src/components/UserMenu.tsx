import React from 'react';
import { useNavigate } from 'react-router-dom';
import { User } from 'lucide-react';
import { displayName } from './account/displayName';
import { useAuth } from './auth/AuthProvider';

const Avatar: React.FC<{ url: unknown }> = ({ url }) => (
  <span className="flex h-8 w-8 flex-shrink-0 items-center justify-center overflow-hidden rounded-lg bg-blue-600">
    {typeof url === 'string' && url ? (
      <img src={url} alt="" className="h-full w-full object-cover" />
    ) : (
      <User className="h-4 w-4 text-white" />
    )}
  </span>
);

/** Link to the account screen, at the bottom of the side menu. */
const UserMenu: React.FC<{ isOpen: boolean }> = ({ isOpen }) => {
  const { user } = useAuth();
  const navigate = useNavigate();
  if (!user) return null;

  return (
    <button
      onClick={() => navigate('/account')}
      title="Mon compte"
      className={`flex items-center gap-2 rounded-lg text-left transition-colors hover:bg-slate-700/50 ${
        isOpen ? 'w-full border border-slate-600/30 bg-slate-800/30 p-2' : ''
      }`}
    >
      <Avatar url={user.user_metadata.avatar_url} />
      {isOpen && (
        <span className="min-w-0">
          <span className="block truncate text-xs font-medium text-white">{displayName(user)}</span>
          <span className="block truncate text-xs text-slate-400">{user.email}</span>
        </span>
      )}
    </button>
  );
};

export default UserMenu;
