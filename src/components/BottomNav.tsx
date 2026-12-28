import React from 'react';
import { Home, Library, ListMusic, Search, Settings } from 'lucide-react';
import { useSonara } from '../store/useSonaraStore';
import type { ScreenName } from '../types';

export const BottomNav: React.FC = () => {
  const { activeScreen, navigate, t } = useSonara();

  const tabs: Array<{ id: ScreenName; label: string; icon: React.ReactNode }> = [
    { id: 'home', label: t.home, icon: <Home size={20} /> },
    { id: 'search', label: t.search, icon: <Search size={20} /> },
    { id: 'library', label: t.library, icon: <Library size={20} /> },
    { id: 'playlists', label: t.playlists, icon: <ListMusic size={20} /> },
    { id: 'settings', label: t.profile, icon: <Settings size={20} /> },
  ];

  const isActive = (id: ScreenName) =>
    activeScreen === id || (id === 'playlists' && activeScreen === 'playlist');

  return (
    <nav className="bottom-nav" style={{ gridTemplateColumns: 'repeat(5, 1fr)' }} aria-label="Main navigation">
      {tabs.map((tab) => (
        <button
          key={tab.id}
          id={`nav-tab-${tab.id}`}
          className={`nav-tab ${isActive(tab.id) ? 'active' : ''}`}
          onClick={() => navigate(tab.id)}
          aria-current={isActive(tab.id) ? 'page' : undefined}
        >
          {tab.icon}
          <span>{tab.label}</span>
        </button>
      ))}
    </nav>
  );
};
